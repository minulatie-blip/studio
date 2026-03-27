
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from "@/firebase";
import { collection, serverTimestamp, query, orderBy, limit, doc } from "firebase/firestore";
import { Send, LogOut, Loader2, UserPlus, Video, Phone, Mic, MicOff, VideoOff, X, PhoneIncoming, FastForward, AlertCircle, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking, setDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

interface ChatInterfaceProps {
  partner: any;
  sessionId: string;
  onEndChat: () => void;
  onAddFriend: (partner: any) => void;
  onNextMatch?: () => void;
}

export function ChatInterface({ partner, sessionId, onEndChat, onAddFriend, onNextMatch }: ChatInterfaceProps) {
  const { user } = useUser();
  const db = useFirestore();
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Call State
  const [isCallActive, setIsCallActive] = useState(false);
  const [callType, setCallType] = useState<"audio" | "video" | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Fetch session to check mode
  const sessionQuery = useMemoFirebase(() => {
    if (!db || !sessionId) return null;
    return doc(db, "chatSessions", sessionId);
  }, [db, sessionId]);
  const { data: session } = useDoc(sessionQuery);

  // Fetch current user gender to enforce rules
  const currentUserQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, "users", user.uid);
  }, [db, user]);
  const { data: currentUserProfile } = useDoc(currentUserQuery);

  // Rule: Male only messages Female, Female only messages Male
  const canMessage = useMemo(() => {
    if (!currentUserProfile || !partner) return false;
    const myGender = currentUserProfile.gender;
    const partnerGender = partner.gender;
    
    if (myGender === "Male" && partnerGender === "Female") return true;
    if (myGender === "Female" && partnerGender === "Male") return true;
    return false;
  }, [currentUserProfile, partner]);

  // Auto-start video if mode is 'live'
  useEffect(() => {
    if (session?.mode === 'live' && !isCallActive) {
      startCall('video');
    }
  }, [session]);

  const messagesQuery = useMemoFirebase(() => {
    if (!db || !sessionId) return null;
    return query(
      collection(db, "chatSessions", sessionId, "messages"),
      orderBy("timestamp", "asc"),
      limit(50)
    );
  }, [db, sessionId]);

  const { data: messages, isLoading: messagesLoading } = useCollection(messagesQuery);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo(0, scrollRef.current.scrollHeight);
    }
  }, [messages]);

  useEffect(() => {
    const getCameraPermission = async () => {
      if (isCallActive) {
        try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({
            video: callType === "video",
            audio: true
          });
          setHasCameraPermission(true);
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          setIsCallActive(false);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable camera permissions in your browser settings to use this app.',
          });
        }
      }
    };

    if (isCallActive) {
      getCameraPermission();
    } else if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isCallActive, callType]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || !user || !db || !sessionId || !canMessage) return;

    const content = inputText.trim();
    const messageData = {
      id: Math.random().toString(36).slice(2),
      chatSessionId: sessionId,
      senderId: user.uid,
      content: content,
      timestamp: serverTimestamp(),
      type: "text",
      isRead: false,
      chatSessionUser1Id: user.uid, 
      chatSessionUser2Id: partner.id 
    };

    addDocumentNonBlocking(collection(db, "chatSessions", sessionId, "messages"), messageData);
    
    // Update friendship last message for list view (WhatsApp style)
    const friendshipRef = doc(db, "users", user.uid, "friendships", partner.id);
    setDocumentNonBlocking(friendshipRef, {
      lastMessage: content,
      lastMessageTime: serverTimestamp(),
      id: partner.id,
      userId: user.uid,
      friendId: partner.id,
      name: partner.username || partner.name,
      avatarUrl: partner.avatarUrl,
      gender: partner.gender
    }, { merge: true });

    setInputText("");
  };

  const startCall = (type: "audio" | "video") => {
    setCallType(type);
    setIsCallActive(true);
  };

  const endCall = () => {
    setIsCallActive(false);
    setCallType(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] bg-card rounded-3xl overflow-hidden border-2 border-primary/20 shadow-2xl relative">
      
      {isCallActive && (
        <div className="absolute inset-0 z-50 bg-background/95 flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
          <div className="relative mb-8 text-center">
            <div className="relative inline-block">
              <Avatar className="w-24 h-24 border-4 border-primary shadow-xl">
                <AvatarImage src={partner.avatarUrl} className="object-cover" />
                <AvatarFallback>{partner.username?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center border-2 border-background">
                {callType === 'video' ? <Video className="w-4 h-4 text-white" /> : <Phone className="w-4 h-4 text-white" />}
              </div>
            </div>
            <h2 className="text-2xl font-headline font-bold mt-4">{partner.username}</h2>
            <p className="text-muted-foreground animate-pulse">In a real {callType} call...</p>
          </div>

          <div className="w-full max-w-sm aspect-video bg-zinc-900 rounded-2xl overflow-hidden mb-8 border-2 border-primary/20 relative shadow-2xl">
            <video 
              ref={videoRef} 
              className="w-full h-full object-cover mirror" 
              autoPlay 
              muted 
              playsInline 
            />
            {!(hasCameraPermission) && hasCameraPermission !== null && (
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <Alert variant="destructive" className="bg-destructive/10 border-none">
                  <AlertCircle className="w-4 h-4" />
                  <AlertTitle>Camera Required</AlertTitle>
                  <AlertDescription>Please allow camera access in your browser.</AlertDescription>
                </Alert>
              </div>
            )}
            <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-lg">
              <span className="text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Live
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <Button 
              size="icon" 
              variant="destructive" 
              className="w-16 h-16 rounded-full shadow-lg shadow-destructive/20 hover:scale-105 transition-transform"
              onClick={endCall}
            >
              <X className="w-8 h-8" />
            </Button>
            {onNextMatch && (
              <Button 
                onClick={onNextMatch}
                size="lg"
                className="h-16 px-8 rounded-full font-bold gradient-bg border-none shadow-xl shadow-primary/20"
              >
                <FastForward className="w-5 h-5 mr-2" />
                Skip User
              </Button>
            )}
          </div>
        </div>
      )}

      <header className="p-4 bg-muted/50 border-b flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10 border-2 border-primary/20">
            <AvatarImage src={partner.avatarUrl} className="object-cover" />
            <AvatarFallback>{partner.username?.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-headline font-bold text-sm leading-none mb-1">{partner.username}</h3>
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">{partner.gender} • Online</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="rounded-full text-primary hover:bg-primary/10" onClick={() => startCall("video")}>
            <Video className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-primary hover:bg-primary/10" onClick={() => startCall("audio")}>
            <Phone className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-primary hover:bg-primary/10" onClick={() => onAddFriend(partner)}>
            <UserPlus className="w-4 h-4" />
          </Button>
          {onNextMatch && (
            <Button variant="ghost" size="icon" className="rounded-full text-primary hover:bg-primary/10" onClick={onNextMatch}>
              <FastForward className="w-4 h-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="rounded-full text-destructive hover:bg-destructive/10" onClick={onEndChat}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messagesLoading && (
          <div className="flex justify-center p-4">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}
        {!canMessage && (
          <Alert className="bg-yellow-500/10 border-yellow-500/20 text-yellow-600 rounded-2xl border-none">
            <AlertCircle className="w-4 h-4" />
            <AlertTitle className="text-xs font-bold">Gender Rules Active</AlertTitle>
            <AlertDescription className="text-[10px]">
              VibeConnect restricts messaging to opposite genders only for matching sessions.
            </AlertDescription>
          </Alert>
        )}
        {messages?.map((msg) => (
          <div key={msg.id} className={cn("flex", msg.senderId === user?.uid ? "justify-end" : "justify-start")}>
            <div className={msg.senderId === user?.uid ? "chat-bubble-right" : "chat-bubble-left"}>
              <p className="text-sm leading-relaxed">{msg.content}</p>
              {msg.timestamp && (
                <span className="text-[9px] opacity-70 mt-1 block text-right">
                  {new Date(msg.timestamp?.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <footer className="p-4 bg-background border-t">
        <div className={cn(
          "flex items-center gap-2 bg-muted/30 rounded-2xl p-1 pl-4",
          !canMessage && "opacity-50 pointer-events-none"
        )}>
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder={canMessage ? "Type a message..." : "Messaging restricted..."}
            className="border-none bg-transparent focus-visible:ring-0 text-base"
            disabled={!canMessage}
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!inputText.trim() || !canMessage}
            className="rounded-xl w-12 h-12 p-0 gradient-bg shadow-lg shadow-primary/20 border-none"
          >
            <Send className="w-5 h-5 text-white" />
          </Button>
        </div>
      </footer>
    </div>
  );
}

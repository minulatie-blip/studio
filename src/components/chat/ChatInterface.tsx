
"use client";

import { useState, useEffect, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, serverTimestamp, query, orderBy, limit } from "firebase/firestore";
import { Send, LogOut, Loader2, UserPlus, Video, Phone, Mic, MicOff, VideoOff, X, PhoneIncoming } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

interface ChatInterfaceProps {
  partner: any;
  sessionId: string;
  onEndChat: () => void;
  onAddFriend: (partner: any) => void;
}

export function ChatInterface({ partner, sessionId, onEndChat, onAddFriend }: ChatInterfaceProps) {
  const { user } = useUser();
  const db = useFirestore();
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Call State
  const [isCallActive, setIsCallActive] = useState(false);
  const [callType, setCallType] = useState<"audio" | "video" | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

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

  // Camera and Audio Handling
  useEffect(() => {
    if (isCallActive) {
      const getMediaPermission = async () => {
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
          console.error('Error accessing media:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Permission Denied',
            description: 'Please enable camera/microphone permissions to call.',
          });
          setIsCallActive(false);
        }
      };
      getMediaPermission();
    } else {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isCallActive, callType]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || !user || !db || !sessionId) return;

    const messageData = {
      id: Math.random().toString(36).slice(2),
      chatSessionId: sessionId,
      senderId: user.uid,
      content: inputText,
      timestamp: serverTimestamp(),
      type: "text",
      isRead: false,
      chatSessionUser1Id: user.uid, 
      chatSessionUser2Id: partner.id 
    };

    try {
      addDocumentNonBlocking(collection(db, "chatSessions", sessionId, "messages"), messageData);
      setInputText("");

      // Simulate partner response
      if (partner.username) {
        setTimeout(() => {
          const responses = [
            "That's cool!", 
            "I'm totally vibing with you.", 
            "Tell me more about yourself.", 
            "Haha, nice!", 
            "😊",
            "Let's jump on a call?"
          ];
          addDocumentNonBlocking(collection(db, "chatSessions", sessionId, "messages"), {
            ...messageData,
            id: Math.random().toString(36).slice(2),
            senderId: partner.id,
            content: responses[Math.floor(Math.random() * responses.length)],
            timestamp: serverTimestamp()
          });
        }, 2000);
      }
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error", description: "Failed to send message." });
    }
  };

  const startCall = (type: "audio" | "video") => {
    setCallType(type);
    setIsCallActive(true);
    toast({ title: `Calling ${partner.username}...` });
  };

  const endCall = () => {
    setIsCallActive(false);
    setCallType(null);
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] bg-card rounded-3xl overflow-hidden border-2 border-primary/20 shadow-2xl relative">
      
      {/* Call Overlay */}
      {isCallActive && (
        <div className="absolute inset-0 z-50 bg-background/95 flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
          <div className="relative mb-8">
            <Avatar className="w-24 h-24 border-4 border-primary">
              <AvatarImage src={partner.avatarUrl} />
              <AvatarFallback>{partner.username?.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center border-2 border-background">
              <PhoneIncoming className="w-4 h-4 text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-headline font-bold mb-2">Calling {partner.username}</h2>
          <p className="text-muted-foreground animate-pulse mb-8">Connecting secure line...</p>

          {callType === "video" && (
            <div className="w-full max-w-sm aspect-video bg-muted rounded-2xl overflow-hidden mb-8 border-2 border-primary/20 relative">
              <video 
                ref={videoRef} 
                className={cn("w-full h-full object-cover", isVideoOff && "hidden")} 
                autoPlay 
                muted 
                playsInline 
              />
              {isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 text-white">
                  <VideoOff className="w-12 h-12 opacity-50" />
                </div>
              )}
              {hasCameraPermission === false && (
                <div className="absolute inset-0 p-4">
                  <Alert variant="destructive">
                    <AlertTitle>Access Required</AlertTitle>
                    <AlertDescription>Enable camera to see preview.</AlertDescription>
                  </Alert>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-6">
            <Button 
              size="icon" 
              variant="outline" 
              className={cn("w-14 h-14 rounded-full border-2", isMicMuted && "bg-destructive text-destructive-foreground border-destructive")}
              onClick={() => setIsMicMuted(!isMicMuted)}
            >
              {isMicMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </Button>
            
            <Button 
              size="icon" 
              variant="destructive" 
              className="w-16 h-16 rounded-full shadow-lg shadow-destructive/20"
              onClick={endCall}
            >
              <X className="w-8 h-8" />
            </Button>

            {callType === "video" && (
              <Button 
                size="icon" 
                variant="outline" 
                className={cn("w-14 h-14 rounded-full border-2", isVideoOff && "bg-destructive text-destructive-foreground border-destructive")}
                onClick={() => setIsVideoOff(!isVideoOff)}
              >
                {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </Button>
            )}
          </div>
        </div>
      )}

      <header className="p-4 bg-muted/50 border-b flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="w-10 h-10 border-2 border-primary/20">
              <AvatarImage src={partner.avatarUrl} />
              <AvatarFallback>{partner.username?.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          </div>
          <div>
            <h3 className="font-headline font-bold text-sm leading-none mb-1">{partner.username}</h3>
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">Active Session</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={() => startCall("audio")}>
            <Phone className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={() => startCall("video")}>
            <Video className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={() => onAddFriend(partner)}>
            <UserPlus className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-destructive" onClick={onEndChat}>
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
        <div className="flex items-center gap-2 bg-muted/30 rounded-2xl p-1 pl-4">
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder="Type a message..." 
            className="border-none bg-transparent focus-visible:ring-0 text-base"
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!inputText.trim()}
            className="rounded-xl w-12 h-12 p-0 gradient-bg shadow-lg shadow-primary/20"
          >
            <Send className="w-5 h-5 text-white" />
          </Button>
        </div>
      </footer>
    </div>
  );
}

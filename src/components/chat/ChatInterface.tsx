"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc, useAuth } from "@/firebase";
import { collection, serverTimestamp, query, orderBy, limit, doc, updateDoc } from "firebase/firestore";
import { Send, LogOut, Loader2, UserPlus, Video, Phone, X, FastForward, AlertCircle, ShieldAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking, setDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { verifyGender } from "@/ai/flows/verify-gender-flow";
import { signOut } from "firebase/auth";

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
  const auth = useAuth();
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Call State
  const [isCallActive, setIsCallActive] = useState(false);
  const [callType, setCallType] = useState<"audio" | "video" | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  // Fetch session
  const sessionQuery = useMemoFirebase(() => {
    if (!db || !sessionId) return null;
    return doc(db, "chatSessions", sessionId);
  }, [db, sessionId]);
  const { data: session } = useDoc(sessionQuery);

  // Fetch current user gender
  const currentUserQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, "users", user.uid);
  }, [db, user]);
  const { data: currentUserProfile } = useDoc(currentUserQuery);

  const canMessage = useMemo(() => {
    if (!currentUserProfile || !partner) return false;
    const myGender = currentUserProfile.gender;
    const partnerGender = partner.gender;
    return (myGender === "Male" && partnerGender === "Female") || (myGender === "Female" && partnerGender === "Male");
  }, [currentUserProfile, partner]);

  // AI Gender Verification Logic
  const performGenderVerification = async () => {
    if (!videoRef.current || !currentUserProfile || isVerifying || isBlocked) return;
    
    setIsVerifying(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const frame = canvas.toDataURL('image/jpeg', 0.5);
        
        const result = await verifyGender({
          photoDataUri: frame,
          claimedGender: currentUserProfile.gender
        });

        if (!result.isMatch) {
          setIsBlocked(true);
          const userRef = doc(db, "users", user!.uid);
          await updateDoc(userRef, { isBlocked: true, blockedAt: serverTimestamp() });
          toast({ 
            variant: "destructive", 
            title: "Security Violation", 
            description: "Gender mismatch detected. Your account has been permanently blocked." 
          });
          setTimeout(() => signOut(auth), 3000);
        }
      }
    } catch (error) {
      console.error("Verification failed", error);
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (session?.mode === 'live' && !isCallActive) {
      startCall('video');
    }
  }, [session]);

  useEffect(() => {
    if (isCallActive && callType === 'video' && stream) {
      // Small delay to let the video start properly before capturing frame
      const timer = setTimeout(performGenderVerification, 3000);
      return () => clearTimeout(timer);
    }
  }, [isCallActive, stream]);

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
          setHasCameraPermission(false);
          setIsCallActive(false);
          toast({ variant: 'destructive', title: 'Camera Access Denied' });
        }
      }
    };

    if (isCallActive) getCameraPermission();
    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
    };
  }, [isCallActive, callType]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || !user || !db || !sessionId || !canMessage || isBlocked) return;
    const content = inputText.trim();
    addDocumentNonBlocking(collection(db, "chatSessions", sessionId, "messages"), {
      id: Math.random().toString(36).slice(2),
      chatSessionId: sessionId,
      senderId: user.uid,
      content,
      timestamp: serverTimestamp(),
      type: "text",
      isRead: false,
      chatSessionUser1Id: user.uid, 
      chatSessionUser2Id: partner.id 
    });
    setInputText("");
  };

  const startCall = (type: "audio" | "video") => {
    setCallType(type);
    setIsCallActive(true);
  };

  if (isBlocked) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-destructive/5 rounded-3xl border-2 border-destructive">
        <ShieldAlert className="w-20 h-20 text-destructive mb-6 animate-bounce" />
        <h2 className="text-3xl font-headline font-bold text-destructive mb-2">Account Blocked</h2>
        <p className="text-muted-foreground">Automatic gender detection identified a violation of our community standards.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] bg-card rounded-3xl overflow-hidden border-2 border-primary/20 shadow-2xl relative">
      
      {/* FULL SCREEN VIDEO CALL OVERLAY */}
      {isCallActive && (
        <div className="absolute inset-0 z-50 bg-black flex flex-col animate-in fade-in zoom-in duration-300">
          {/* Remote Video (Full Screen Placeholder) */}
          <div className="flex-1 relative bg-zinc-900 overflow-hidden">
             {/* In a real WebRTC app, this would be the remote video stream */}
             <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Avatar className="w-32 h-32 border-4 border-primary/50 mb-4 animate-pulse">
                  <AvatarImage src={partner.avatarUrl} className="object-cover" />
                  <AvatarFallback>{partner.username?.charAt(0)}</AvatarFallback>
                </Avatar>
                <h2 className="text-2xl font-headline font-bold text-white">{partner.username}</h2>
                <p className="text-primary animate-pulse font-medium">Connecting live...</p>
             </div>

             {/* Partner Info Overlay */}
             <div className="absolute top-6 left-6 z-10 flex items-center gap-3 bg-black/40 backdrop-blur-md p-3 rounded-2xl border border-white/10">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={partner.avatarUrl} className="object-cover" />
                  <AvatarFallback>{partner.username?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="text-white">
                  <p className="text-sm font-bold leading-none">{partner.username}</p>
                  <p className="text-[10px] opacity-70 uppercase tracking-tighter">{partner.gender}</p>
                </div>
             </div>

             {/* LOCAL VIDEO PREVIEW (Small PIP) */}
             <div className="absolute bottom-24 right-6 w-32 md:w-48 aspect-[3/4] bg-black rounded-2xl border-2 border-primary/40 overflow-hidden shadow-2xl transition-all">
                <video ref={videoRef} className="w-full h-full object-cover mirror" autoPlay muted playsInline />
                {!hasCameraPermission && hasCameraPermission !== null && (
                  <div className="absolute inset-0 flex items-center justify-center bg-destructive/10">
                    <AlertCircle className="w-6 h-6 text-destructive" />
                  </div>
                )}
                <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-primary/80 rounded-full">
                  <span className="text-[8px] font-bold text-white uppercase">You</span>
                </div>
             </div>

             {/* Call Controls Overlay */}
             <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center gap-4 px-6">
                <Button 
                  size="icon" 
                  variant="destructive" 
                  className="w-14 h-14 rounded-full shadow-2xl hover:scale-110 transition-transform"
                  onClick={() => setIsCallActive(false)}
                >
                  <X className="w-6 h-6" />
                </Button>
                {onNextMatch && (
                  <Button 
                    onClick={onNextMatch}
                    size="lg"
                    className="h-14 px-8 rounded-full font-bold bg-white text-black hover:bg-zinc-200 shadow-2xl"
                  >
                    <FastForward className="w-5 h-5 mr-2" />
                    Skip
                  </Button>
                )}
             </div>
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
          <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={() => startCall("video")}>
            <Video className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={() => onAddFriend(partner)}>
            <UserPlus className="w-4 h-4" />
          </Button>
          {onNextMatch && (
            <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={onNextMatch}>
              <FastForward className="w-4 h-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="rounded-full text-destructive" onClick={onEndChat}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {!canMessage && (
          <Alert className="bg-yellow-500/10 border-yellow-500/20 text-yellow-600 rounded-2xl border-none">
            <AlertCircle className="w-4 h-4" />
            <AlertTitle className="text-xs font-bold">Gender Matching Active</AlertTitle>
            <AlertDescription className="text-[10px]">
              You can only chat and video call with the opposite gender.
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
        <div className={cn("flex items-center gap-2 bg-muted/30 rounded-2xl p-1 pl-4", (!canMessage || isBlocked) && "opacity-50 pointer-events-none")}>
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder={canMessage ? "Type a message..." : "Chat restricted..."}
            className="border-none bg-transparent focus-visible:ring-0 text-base"
            disabled={!canMessage || isBlocked}
          />
          <Button onClick={handleSendMessage} disabled={!inputText.trim() || !canMessage} className="rounded-xl w-12 h-12 p-0 gradient-bg border-none">
            <Send className="w-5 h-5 text-white" />
          </Button>
        </div>
      </footer>
    </div>
  );
}

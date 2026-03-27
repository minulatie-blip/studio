"use client";

import { useState, useEffect, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, addDoc, serverTimestamp, query, orderBy, limit } from "firebase/firestore";
import { Smile, Send, MoreVertical, Flag, UserPlus, X, LogOut, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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

  // 1. Subscribe to real-time messages for this session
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

  const handleSendMessage = async () => {
    if (!inputText.trim() || !user || !db || !sessionId) return;

    const messageData = {
      chatSessionId: sessionId,
      senderId: user.uid,
      content: inputText,
      timestamp: serverTimestamp(),
      type: "text",
      isRead: false,
      // Denormalized IDs for rules
      chatSessionUser1Id: user.uid, 
      chatSessionUser2Id: partner.id // Simple hack for demo mode
    };

    try {
      await addDoc(collection(db, "chatSessions", sessionId, "messages"), messageData);
      setInputText("");

      // Simulate a response for demo users
      if (partner.username) {
        setTimeout(async () => {
          const responses = ["That's cool!", "I'm totally vibing with you.", "Tell me more about yourself.", "Haha, nice!", "😊"];
          await addDoc(collection(db, "chatSessions", sessionId, "messages"), {
            ...messageData,
            senderId: "demo_user",
            content: responses[Math.floor(Math.random() * responses.length)],
            timestamp: serverTimestamp()
          });
        }, 2000);
      }
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error", description: "Failed to send message." });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] bg-card rounded-3xl overflow-hidden border-2 border-primary/20 shadow-2xl">
      {/* Header */}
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
          <Button variant="ghost" size="icon" className="rounded-full text-primary" onClick={() => onAddFriend(partner)}>
            <UserPlus className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full text-destructive" onClick={onEndChat}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Messages */}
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

      {/* Input */}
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

"use client";

import { useState, useEffect, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Smile, Send, MoreVertical, Flag, UserPlus, X, LogOut, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { GenerateDemoUserForMatchingOutput } from "@/ai/flows/generate-demo-user-for-matching";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  text: string;
  sender: "me" | "them";
  timestamp: Date;
}

interface ChatInterfaceProps {
  partner: GenerateDemoUserForMatchingOutput;
  onEndChat: () => void;
  onAddFriend: (partner: GenerateDemoUserForMatchingOutput) => void;
}

export function ChatInterface({ partner, onEndChat, onAddFriend }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([
    { id: "1", text: `Hey! I'm ${partner.username}. Nice to meet you!`, sender: "them", timestamp: new Date() }
  ]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo(0, scrollRef.current.scrollHeight);
    }
  }, [messages, isTyping]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: "me",
      timestamp: new Date()
    };

    setMessages([...messages, newMessage]);
    setInputText("");

    // Simulate partner response
    setTimeout(() => {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const responses = [
          "That's interesting! Tell me more.",
          "Wow, really? 😊",
          "I agree with that!",
          "Cool! By the way, how's your day going?",
          "Haha, nice one!",
          "I've always wanted to try that."
        ];
        const partnerMsg: Message = {
          id: (Date.now() + 1).toString(),
          text: responses[Math.floor(Math.random() * responses.length)],
          sender: "them",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, partnerMsg]);
      }, 1500);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] bg-card rounded-3xl overflow-hidden border-2 border-primary/20 shadow-2xl">
      {/* Header */}
      <header className="p-4 bg-muted/50 border-b flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="w-10 h-10 border-2 border-primary/20">
              <AvatarImage src={partner.avatarUrl} />
              <AvatarFallback>{partner.username.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          </div>
          <div>
            <h3 className="font-headline font-bold text-sm leading-none mb-1">{partner.username}</h3>
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">Online</p>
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
        {messages.map((msg) => (
          <div key={msg.id} className={cn("flex", msg.sender === "me" ? "justify-end" : "justify-start")}>
            <div className={msg.sender === "me" ? "chat-bubble-right" : "chat-bubble-left"}>
              <p className="text-sm leading-relaxed">{msg.text}</p>
              <span className="text-[9px] opacity-70 mt-1 block text-right">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="chat-bubble-left flex gap-1 items-center py-3">
              <div className="w-1.5 h-1.5 bg-foreground/30 rounded-full animate-bounce" />
              <div className="w-1.5 h-1.5 bg-foreground/30 rounded-full animate-bounce [animation-delay:0.2s]" />
              <div className="w-1.5 h-1.5 bg-foreground/30 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <footer className="p-4 bg-background border-t">
        <div className="flex items-center gap-2 bg-muted/30 rounded-2xl p-1 pl-4">
          <Button variant="ghost" size="icon" className="text-muted-foreground">
            <Smile className="w-6 h-6" />
          </Button>
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder="Type a message..." 
            className="border-none bg-transparent focus-visible:ring-0 text-base"
          />
          <Button 
            onClick={handleSendMessage}
            className="rounded-xl w-12 h-12 p-0 gradient-bg shadow-lg shadow-primary/20"
          >
            <Send className="w-5 h-5 text-white" />
          </Button>
        </div>
      </footer>
    </div>
  );
}
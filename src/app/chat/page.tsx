"use client";

import { useState, useEffect, use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { Button } from "@/components/ui/button";
import { GenerateDemoUserForMatchingOutput, generateDemoUserForMatching } from "@/ai/flows/generate-demo-user-for-matching";
import { useLocalUser } from "@/hooks/use-local-user";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MessageCircle, RefreshCw, Zap, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ChatPage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const _searchParams = use(props.searchParams);
  const { user, loading: userLoading } = useLocalUser();
  const [partner, setPartner] = useState<GenerateDemoUserForMatchingOutput | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleMatch = async () => {
    setIsMatching(true);
    setPartner(null);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const newPartner = await generateDemoUserForMatching({});
      setPartner(newPartner);
      toast({ title: "Connected!", description: `Say hello to ${newPartner.username}` });
    } catch (error) {
      toast({ variant: "destructive", title: "Matching Error", description: "Could not find a partner. Try again." });
    } finally {
      setIsMatching(false);
    }
  };

  const handleAddFriend = (p: GenerateDemoUserForMatchingOutput) => {
    const friends = JSON.parse(localStorage.getItem("vibeconnect_friends") || "[]");
    const newFriend = {
      id: Math.random().toString(36).substr(2, 9),
      name: p.username,
      gender: p.gender,
      avatarUrl: p.avatarUrl
    };
    localStorage.setItem("vibeconnect_friends", JSON.stringify([...friends, newFriend]));
    toast({ title: "Friend Added", description: `${p.username} is now in your friend list!` });
  };

  if (userLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Navbar />
        <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6">
          <MessageCircle className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-headline font-bold mb-4">Profile Required</h2>
        <p className="text-muted-foreground mb-8 max-w-sm">You need a profile to start chatting with others anonymously.</p>
        <Button onClick={() => router.push("/profile")} size="lg" className="rounded-2xl h-14 px-8 font-bold">
          Setup Profile
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8 h-full flex flex-col justify-center">
        {!partner && !isMatching ? (
          <div className="text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
              <div className="relative w-32 h-32 gradient-bg rounded-full mx-auto flex items-center justify-center text-white shadow-2xl">
                <Zap className="w-16 h-16 animate-pulse" />
              </div>
            </div>
            
            <div>
              <h1 className="text-4xl font-headline font-bold mb-4">Ready to Vibe?</h1>
              <p className="text-muted-foreground max-w-xs mx-auto">Click below to find a random online person to chat with.</p>
            </div>

            <Button onClick={handleMatch} size="lg" className="w-full h-20 text-xl font-bold rounded-3xl shadow-xl shadow-primary/20 gradient-bg">
              <Sparkles className="mr-2 h-6 w-6" />
              Find Random Partner
            </Button>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-muted/50 border">
                <p className="text-2xl font-headline font-bold text-primary">1.2k+</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Online Now</p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/50 border">
                <p className="text-2xl font-headline font-bold text-primary">98%</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Match Rate</p>
              </div>
            </div>
          </div>
        ) : isMatching ? (
          <div className="text-center space-y-12">
            <div className="flex flex-col items-center gap-8">
              <div className="relative">
                <div className="w-32 h-32 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <RefreshCw className="w-10 h-10 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-headline font-bold animate-pulse">Scanning Waves...</h2>
                <p className="text-muted-foreground">Smart Matching System in progress</p>
              </div>
            </div>
          </div>
        ) : (
          <ChatInterface 
            partner={partner!} 
            onEndChat={() => setPartner(null)} 
            onAddFriend={handleAddFriend}
          />
        )}
      </main>
    </div>
  );
}

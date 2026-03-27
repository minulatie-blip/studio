
"use client";

import { use, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Sparkles, Zap, ShieldCheck, Users, Hand, MessageSquare, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Home(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const unwrappedParams = use(props.params);
  const unwrappedSearchParams = use(props.searchParams);
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const usersQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, "users"), orderBy("updatedAt", "desc"), limit(24));
  }, [db]);

  const { data: liveUsers, isLoading: usersLoading } = useCollection(usersQuery);

  const handleSayHi = (targetUser: any) => {
    if (!user) {
      toast({ title: "Auth Required", description: "Please sign in to say hi!" });
      router.push("/profile");
      return;
    }
    toast({ title: "Wave Sent!", description: `Sending a 'Hi' to ${targetUser.username}...` });
    router.push(`/chat?uid=${targetUser.id}&msg=Hi! 👋`);
  };

  const handleChat = (targetUser: any) => {
    if (!user) {
      router.push("/profile");
      return;
    }
    router.push(`/chat?uid=${targetUser.id}`);
  };

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pt-20">
      <Navbar />
      
      <main className="max-w-6xl mx-auto px-6 py-12 flex flex-col items-center">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm animate-bounce">
            <Sparkles className="w-4 h-4" />
            <span>Real people, real vibes</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-headline font-bold mb-6 tracking-tight leading-tight">
            Connect with <br />
            <span className="text-primary italic">Live Vibes</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            Instant real-time chat, video calls, and meaningful connections. Find your next great vibe today.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center w-full sm:w-auto">
            <Button 
              size="lg" 
              className="h-16 px-10 text-lg font-bold rounded-2xl shadow-xl shadow-primary/20 transition-transform active:scale-95 gradient-bg border-none"
              onClick={() => router.push("/chat")}
            >
              <Zap className="mr-2 h-6 w-6" />
              Quick Match
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="h-16 px-10 text-lg font-bold rounded-2xl border-2"
              asChild
            >
              <Link href="/friends">
                My Connections
              </Link>
            </Button>
          </div>
        </div>

        {/* Live Users Section */}
        <div className="w-full mb-24">
          <div className="flex items-center justify-between mb-8 border-b pb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.6)]" />
              <h2 className="text-2xl font-headline font-bold">People Online</h2>
            </div>
            <span className="text-muted-foreground text-sm font-medium">{liveUsers?.length || 0} active now</span>
          </div>

          {usersLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-3xl p-4 aspect-[4/5] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {liveUsers?.filter(u => u.id !== user?.uid).map((u) => (
                <div 
                  key={u.id} 
                  className="group relative bg-card rounded-3xl border border-border/50 hover:border-primary/50 transition-all hover:shadow-xl hover:shadow-primary/5 p-3 flex flex-col"
                >
                  {/* Profile Header */}
                  <div 
                    className="relative aspect-square rounded-2xl overflow-hidden mb-3 cursor-pointer group"
                    onClick={() => router.push(`/users/${u.id}`)}
                  >
                    <Avatar className="w-full h-full rounded-none transition-transform group-hover:scale-110 duration-500">
                      <AvatarImage src={u.avatarUrl} className="object-cover" />
                      <AvatarFallback className="text-2xl">{u.username?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <ExternalLink className="text-white w-6 h-6" />
                    </div>
                    <div className="absolute top-2 right-2">
                      <div className={cn(
                        "w-2.5 h-2.5 rounded-full border-2 border-card",
                        u.isOnline ? "bg-green-500 online-pulse" : "bg-zinc-500"
                      )} />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="px-1 mb-4 flex-1">
                    <p className="font-bold text-sm truncate">{u.username}</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">
                        {u.gender || "Viber"}
                      </p>
                      {u.isPhonePublic && <Phone className="w-2.5 h-2.5 text-primary" />}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => handleSayHi(u)}
                      variant="secondary" 
                      size="sm" 
                      className="flex-1 h-8 rounded-xl text-[10px] font-bold"
                    >
                      <Hand className="w-3 h-3 mr-1" />
                      Hi
                    </Button>
                    <Button 
                      onClick={() => handleChat(u)}
                      variant="default" 
                      size="sm" 
                      className="flex-1 h-8 rounded-xl text-[10px] font-bold gradient-bg border-none"
                    >
                      <MessageSquare className="w-3 h-3 mr-1" />
                      Chat
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
          <div className="p-8 rounded-3xl bg-card border border-border/50 hover:border-primary/50 transition-all group">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-headline font-bold mb-3">Instant Match</h3>
            <p className="text-muted-foreground">Our smart algorithm connects you with compatible partners in seconds. No waiting around.</p>
          </div>

          <div className="p-8 rounded-3xl bg-card border border-border/50 hover:border-primary/50 transition-all group">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-headline font-bold mb-3">Safe & Secure</h3>
            <p className="text-muted-foreground">Privacy is our priority. Your data is stored securely and you're always in control of your sessions.</p>
          </div>

          <div className="p-8 rounded-3xl bg-card border border-border/50 hover:border-primary/50 transition-all group">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-headline font-bold mb-3">Add Friends</h3>
            <p className="text-muted-foreground">Vibe with someone? Add them to your friend list and keep the conversation going forever.</p>
          </div>
        </div>
      </main>
    </div>
  );
}

import { Phone } from "lucide-react";

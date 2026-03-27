
"use client";

import { use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { MessageCircle, Sparkles, Zap, ShieldCheck, Users, Globe } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export default function Home(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const _searchParams = use(props.searchParams);
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();

  const usersQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, "users"), orderBy("updatedAt", "desc"), limit(12));
  }, [db]);

  const { data: liveUsers, isLoading: usersLoading } = useCollection(usersQuery);

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pt-20">
      <Navbar />
      
      <main className="max-w-6xl mx-auto px-6 py-12 flex flex-col items-center">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm animate-bounce">
            <Sparkles className="w-4 h-4" />
            <span>New connections are waiting</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-headline font-bold mb-6 tracking-tight leading-tight">
            Find Your Next <br />
            <span className="text-primary italic">Great Connection</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            The modern platform to chat randomly, meet new people, and grow your friend list instantly with VibeConnect.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center w-full sm:w-auto">
            <Button 
              size="lg" 
              className="h-16 px-10 text-lg font-bold rounded-2xl shadow-xl shadow-primary/20 transition-transform active:scale-95 gradient-bg"
              onClick={() => router.push("/chat")}
            >
              <MessageCircle className="mr-2 h-6 w-6" />
              Chat Online Now
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="h-16 px-10 text-lg font-bold rounded-2xl border-2"
              asChild
            >
              <Link href="/profile">
                {user ? "View My Profile" : "Create Profile"}
              </Link>
            </Button>
          </div>
        </div>

        {/* Live Users Section */}
        <div className="w-full mb-24">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
              <h2 className="text-2xl font-headline font-bold">Live Vibes</h2>
            </div>
            <Link href="/chat" className="text-primary text-sm font-bold hover:underline">See all activity</Link>
          </div>

          {usersLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-square rounded-3xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {liveUsers?.map((u) => (
                <div 
                  key={u.id} 
                  className="group relative aspect-square rounded-3xl overflow-hidden cursor-pointer hover:ring-4 ring-primary/20 transition-all"
                  onClick={() => router.push(`/chat`)}
                >
                  <Avatar className="w-full h-full rounded-none">
                    <AvatarImage src={u.avatarUrl} className="object-cover" />
                    <AvatarFallback className="text-2xl">{u.username?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <p className="font-bold text-sm truncate">{u.username}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        u.isOnline ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]" : "bg-zinc-500"
                      )} />
                      <span className="text-[10px] font-medium opacity-80 uppercase tracking-tighter">
                        {u.isOnline ? "Online" : "Away"}
                      </span>
                    </div>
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

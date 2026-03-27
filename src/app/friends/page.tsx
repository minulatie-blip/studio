
"use client";

import { useState, use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Video, Search, Zap, Loader2, MessageSquareText, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy } from "firebase/firestore";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function FriendsPage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const params = use(props.params);
  const searchParams = use(props.searchParams);
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const friendsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "users", user.uid, "friendships"),
      orderBy("lastMessageTime", "desc")
    );
  }, [db, user]);

  const { data: friends, isLoading: friendsLoading } = useCollection(friendsQuery);

  const filteredFriends = friends?.filter(f => 
    f.name?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const formatTime = (timestamp: any) => {
    if (!timestamp) return "";
    const date = new Date(timestamp.seconds * 1000);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (isUserLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Navbar />
        <h2 className="text-3xl font-headline font-bold mb-4">Connect to Vibe</h2>
        <p className="text-muted-foreground mb-8">Login to manage your social connections.</p>
        <Button onClick={() => router.push('/profile')} size="lg" className="rounded-2xl h-14">
          Go to Profile
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-xl mx-auto py-8">
        <div className="px-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-headline font-bold">Messages</h1>
            <Button size="icon" variant="ghost" className="rounded-full bg-primary/10 text-primary" onClick={() => router.push('/chat?mode=live')}>
               <Video className="w-5 h-5" />
            </Button>
          </div>

          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats..." 
              className="h-11 pl-10 rounded-xl bg-card border-none shadow-sm focus-visible:ring-1"
            />
          </div>
        </div>

        {friendsLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredFriends.length === 0 ? (
          <div className="px-6 text-center py-20 flex flex-col items-center">
            <div className="w-16 h-16 rounded-3xl bg-muted flex items-center justify-center text-muted-foreground mb-4">
              <MessageSquareText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-headline font-bold">No chats yet</h3>
            <p className="text-sm text-muted-foreground mb-6">Find real vibes on the home page or match randomly.</p>
            <Button variant="default" onClick={() => router.push('/chat')} className="rounded-xl gradient-bg border-none px-8">
              Start Matching
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filteredFriends.map((friend) => (
              <button 
                key={friend.id} 
                onClick={() => router.push(`/chat?uid=${friend.id}`)}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-muted/30 transition-colors text-left"
              >
                <div className="relative">
                  <Avatar className="w-14 h-14 border-2 border-primary/10">
                    <AvatarImage src={friend.avatarUrl} className="object-cover" />
                    <AvatarFallback className="font-bold">{friend.name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {/* Mocking online status for now */}
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-background" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-base truncate">{friend.name}</h3>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      {formatTime(friend.lastMessageTime)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground truncate max-w-[85%]">
                      {friend.lastMessage || "No messages yet"}
                    </p>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

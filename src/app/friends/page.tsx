"use client";

import { useState, use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPlus, MessageCircle, Trash2, Search, Sparkles, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, serverTimestamp, doc } from "firebase/firestore";
import { generateFriendProfileWithAvatar } from "@/ai/flows/generate-friend-profile-with-avatar";
import { cn } from "@/lib/utils";
import { setDocumentNonBlocking, deleteDocumentNonBlocking } from "@/firebase/non-blocking-updates";

export default function FriendsPage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const { toast } = useToast();

  const friendsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, "users", user.uid, "friendships");
  }, [db, user]);

  const { data: friends, isLoading: friendsLoading } = useCollection(friendsQuery);

  const handleAddRandomFriend = async () => {
    if (!user || !db) return;
    setIsAdding(true);
    try {
      const result = await generateFriendProfileWithAvatar({});
      const friendId = "ai_" + Math.random().toString(36).slice(2, 9);
      
      const friendshipRef = doc(db, "users", user.uid, "friendships", friendId);
      setDocumentNonBlocking(friendshipRef, {
        id: friendId,
        userId: user.uid, // Required by security rules
        friendId: friendId,
        name: result.name,
        gender: result.gender,
        avatarUrl: result.avatarUrl,
        createdAt: serverTimestamp()
      }, { merge: true });
      
      toast({ title: "New Friend!", description: `${result.name} added to your vibe circle.` });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsAdding(false);
    }
  };

  const removeFriend = async (friendDocId: string) => {
    if (!user || !db) return;
    try {
      const friendshipRef = doc(db, "users", user.uid, "friendships", friendDocId);
      deleteDocumentNonBlocking(friendshipRef);
      toast({ title: "Friend Removed" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const filteredFriends = friends?.filter(f => 
    f.name?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  if (isUserLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Navbar />
        <h2 className="text-3xl font-headline font-bold mb-4">Connect to Vibe</h2>
        <p className="text-muted-foreground mb-8">Login to manage your social connections.</p>
        <Button onClick={() => window.location.href = '/profile'} size="lg" className="rounded-2xl h-14">
          Go to Profile
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-headline font-bold mb-2">Social Hub</h1>
            <p className="text-muted-foreground">Manage your real and AI connections.</p>
          </div>
          <Button onClick={handleAddRandomFriend} disabled={isAdding} className="rounded-2xl h-14 px-8 font-bold shadow-lg shadow-primary/20">
            {isAdding ? <Sparkles className="w-5 h-5 mr-2 animate-spin" /> : <UserPlus className="w-5 h-5 mr-2" />}
            {isAdding ? "Generating..." : "Discover AI Friend"}
          </Button>
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
          <Input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your circle..." 
            className="h-14 pl-12 rounded-2xl bg-card border-none shadow-sm"
          />
        </div>

        {friendsLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : filteredFriends.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-3xl border border-dashed flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-headline font-bold">Circle is empty</h3>
            <p className="text-muted-foreground mb-6">Start chatting or add an AI friend to get started.</p>
            <Button variant="outline" onClick={handleAddRandomFriend} disabled={isAdding} className="rounded-xl">
              Add One Now
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFriends.map((friend) => (
              <Card key={friend.id} className="group rounded-3xl overflow-hidden border-none shadow-xl shadow-primary/5 hover:shadow-primary/10 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-6">
                    <Avatar className="w-14 h-14 border-2 border-primary/20">
                      <AvatarImage src={friend.avatarUrl} />
                      <AvatarFallback>{friend.name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-headline font-bold text-lg truncate">{friend.name}</h3>
                      <div className="flex gap-2 items-center">
                         <span className={cn(
                          "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                          friend.gender === "Female" ? "bg-pink-500/10 text-pink-500" : "bg-blue-500/10 text-blue-500"
                        )}>
                          {friend.gender}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button variant="secondary" className="flex-1 rounded-xl h-11" onClick={() => window.location.href = '/chat'}>
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Chat
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="rounded-xl h-11 w-11 text-destructive hover:bg-destructive/10"
                      onClick={() => removeFriend(friend.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
"use client";

import { useState, useEffect, use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPlus, MessageCircle, Trash2, Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { generateFriendProfileWithAvatar } from "@/ai/flows/generate-friend-profile-with-avatar";
import { cn } from "@/lib/utils";

interface Friend {
  id: string;
  name: string;
  gender: "Male" | "Female";
  avatarUrl?: string;
}

export default function FriendsPage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const _searchParams = use(props.searchParams);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem("vibeconnect_friends");
    if (saved) {
      setFriends(JSON.parse(saved));
    }
  }, []);

  const handleAddRandomFriend = async () => {
    setIsAdding(true);
    try {
      const result = await generateFriendProfileWithAvatar({});
      const newFriend: Friend = {
        id: Math.random().toString(36).substr(2, 9),
        name: result.name,
        gender: result.gender as "Male" | "Female",
        avatarUrl: result.avatarUrl
      };
      const updated = [newFriend, ...friends];
      setFriends(updated);
      localStorage.setItem("vibeconnect_friends", JSON.stringify(updated));
      toast({ title: "New Friend!", description: `${newFriend.name} was added to your list.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to generate a friend." });
    } finally {
      setIsAdding(false);
    }
  };

  const removeFriend = (id: string) => {
    const updated = friends.filter(f => f.id !== id);
    setFriends(updated);
    localStorage.setItem("vibeconnect_friends", JSON.stringify(updated));
    toast({ title: "Friend Removed" });
  };

  const filteredFriends = friends.filter(f => 
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-headline font-bold mb-2">My Friends</h1>
            <p className="text-muted-foreground">Keep track of everyone you've connected with.</p>
          </div>
          <Button onClick={handleAddRandomFriend} disabled={isAdding} className="rounded-2xl h-14 px-8 font-bold shadow-lg shadow-primary/20">
            {isAdding ? <Sparkles className="w-5 h-5 mr-2 animate-spin" /> : <UserPlus className="w-5 h-5 mr-2" />}
            {isAdding ? "Finding Friend..." : "Add New Friend"}
          </Button>
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
          <Input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends..." 
            className="h-14 pl-12 rounded-2xl bg-card border-none shadow-sm focus-visible:ring-primary"
          />
        </div>

        {filteredFriends.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-3xl border border-dashed flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-headline font-bold">No friends found</h3>
            <p className="text-muted-foreground mb-6">Start by adding a random friend or chatting online.</p>
            <Button variant="outline" onClick={handleAddRandomFriend} disabled={isAdding} className="rounded-xl">
              Add One Now
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFriends.map((friend) => (
              <Card key={friend.id} className="group rounded-3xl overflow-hidden border-none shadow-xl shadow-primary/5 hover:shadow-primary/10 transition-all hover:-translate-y-1">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-6">
                    <Avatar className="w-14 h-14 border-2 border-primary/20">
                      <AvatarImage src={friend.avatarUrl} />
                      <AvatarFallback>{friend.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-headline font-bold text-lg truncate">{friend.name}</h3>
                      <p className={cn(
                        "text-xs font-bold uppercase tracking-wider",
                        friend.gender === "Female" ? "text-pink-500" : "text-blue-500"
                      )}>
                        {friend.gender}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button variant="secondary" className="flex-1 rounded-xl h-11" asChild>
                      <a href={`/chat`}>
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Chat
                      </a>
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

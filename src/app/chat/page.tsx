
"use client";

import { useState, use, useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { Button } from "@/components/ui/button";
import { useUser, useFirestore } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, query, where, getDocs, limit, getDoc, orderBy } from "firebase/firestore";
import { generateDemoUserForMatching } from "@/ai/flows/generate-demo-user-for-matching";
import { useToast } from "@/hooks/use-toast";
import { MessageCircle, RefreshCw, Zap, Sparkles, Loader2, Video } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { addDocumentNonBlocking, setDocumentNonBlocking } from "@/firebase/non-blocking-updates";

export default function ChatPage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const searchParams = use(props.searchParams);
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const [partner, setPartner] = useState<any>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  // Mode determines if we should auto-start video
  const mode = searchParams.mode;

  // Handle direct navigation or "Live" mode initialization
  useEffect(() => {
    const targetUid = searchParams.uid;
    const initialMsg = searchParams.msg;

    if (targetUid && user && db && !partner && !isMatching) {
      initializeDirectChat(targetUid, initialMsg);
    } else if (mode === 'live' && user && db && !partner && !isMatching) {
      handleMatch(true);
    }
  }, [searchParams, user, db]);

  const initializeDirectChat = async (targetUid: string, initialMsg?: string) => {
    setIsInitializing(true);
    try {
      const userSnap = await getDoc(doc(db, "users", targetUid));
      if (!userSnap.exists()) {
        toast({ variant: "destructive", title: "User Not Found" });
        return;
      }
      const partnerData = { ...userSnap.data(), id: targetUid };

      const sessionsRef = collection(db, "chatSessions");
      const q = query(
        sessionsRef,
        where("user1Id", "in", [user!.uid, targetUid]),
        where("isActive", "==", true),
        limit(20)
      );
      
      const sessionSnap = await getDocs(q);
      let sessionId = null;
      
      const existing = sessionSnap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === user!.uid && data.user2Id === targetUid) ||
               (data.user1Id === targetUid && data.user2Id === user!.uid);
      });

      if (existing) {
        sessionId = existing.id;
      } else {
        const newSession = await addDoc(collection(db, "chatSessions"), {
          user1Id: user!.uid,
          user2Id: targetUid,
          partnerInfo: {
            username: partnerData.username,
            avatarUrl: partnerData.avatarUrl,
            gender: partnerData.gender
          },
          startTime: serverTimestamp(),
          isActive: true
        });
        sessionId = newSession.id;

        if (initialMsg) {
          addDocumentNonBlocking(collection(db, "chatSessions", sessionId, "messages"), {
            id: Math.random().toString(36).slice(2),
            chatSessionId: sessionId,
            senderId: user!.uid,
            content: initialMsg,
            timestamp: serverTimestamp(),
            type: "text",
            isRead: false,
            chatSessionUser1Id: user!.uid,
            chatSessionUser2Id: targetUid
          });
        }
      }

      setPartner(partnerData);
      setCurrentSessionId(sessionId);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Connection Error", description: error.message });
    } finally {
      setIsInitializing(false);
    }
  };

  const handleMatch = async (autoVideo = false) => {
    if (!user || !db) return;
    setIsMatching(true);
    setPartner(null);
    setCurrentSessionId(null);
    
    try {
      // 1. Get current user's gender
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const currentUserData = userSnap.data();
      const targetGender = currentUserData?.gender === "Male" ? "Female" : "Male";

      // 2. Query for users of the opposite gender
      // Removed the inequality filter on 'id' to avoid index requirements
      const usersRef = collection(db, "users");
      const q = query(
        usersRef, 
        where("gender", "==", targetGender),
        limit(30)
      );
      
      const querySnap = await getDocs(q);
      let partnerData: any = null;
      let partnerId: string = "";

      // Filter current user out in-memory to avoid composite index error
      const availablePartners = querySnap.docs.filter(d => d.id !== user.uid);

      if (availablePartners.length > 0) {
        // Pick a random real user from the results
        const randomDoc = availablePartners[Math.floor(Math.random() * availablePartners.length)];
        partnerData = randomDoc.data();
        partnerId = randomDoc.id;
      } else {
        // 3. Fallback to demo user if no real user matches
        const demo = await generateDemoUserForMatching({});
        partnerData = {
          ...demo,
          gender: targetGender
        };
        partnerId = "demo_" + Math.random().toString(36).slice(2, 9);
      }
      
      const sessionRef = await addDoc(collection(db, "chatSessions"), {
        user1Id: user.uid,
        user2Id: partnerId,
        partnerInfo: partnerData,
        startTime: serverTimestamp(),
        isActive: true,
        mode: autoVideo ? 'live' : 'standard'
      });
      
      setPartner({ ...partnerData, id: partnerId });
      setCurrentSessionId(sessionRef.id);
      
      toast({ title: "Vibe Match!", description: `Connected with ${partnerData.username}` });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Match Error", description: error.message });
    } finally {
      setIsMatching(false);
    }
  };

  const handleAddFriend = (p: any) => {
    if (!user || !db) return;
    const friendshipRef = doc(db, "users", user.uid, "friendships", p.id);
    setDocumentNonBlocking(friendshipRef, {
      id: p.id,
      userId: user.uid,
      friendId: p.id,
      name: p.username || p.name,
      avatarUrl: p.avatarUrl,
      gender: p.gender,
      createdAt: serverTimestamp()
    }, { merge: true });
    toast({ title: "Friend Added", description: `${p.username} is now in your circle.` });
  };

  if (isUserLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Navbar />
        <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6">
          <MessageCircle className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-headline font-bold mb-4">Auth Required</h2>
        <p className="text-muted-foreground mb-8 max-w-sm">Sign in to start matching and connecting with real people.</p>
        <Button onClick={() => router.push("/profile")} size="lg" className="rounded-2xl h-14 px-8 font-bold">
          Sign In / Sign Up
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8 h-full flex flex-col justify-center">
        {isInitializing ? (
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
            <p className="text-muted-foreground font-medium">Connecting to vibe...</p>
          </div>
        ) : !partner && !isMatching ? (
          <div className="text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
              <div className="relative w-32 h-32 gradient-bg rounded-full mx-auto flex items-center justify-center text-white shadow-2xl">
                <Video className="w-16 h-16 animate-pulse" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-4xl font-headline font-bold">Go Live</h1>
              <p className="text-muted-foreground max-w-xs mx-auto">Instant video matching with the opposite gender. Ready to vibe?</p>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={() => handleMatch(true)} size="lg" className="w-full h-20 text-xl font-bold rounded-3xl shadow-xl shadow-primary/20 gradient-bg border-none">
                <Sparkles className="mr-2 h-6 w-6" />
                Start Video Match
              </Button>
              <Button variant="ghost" onClick={() => handleMatch(false)} className="rounded-2xl">
                Standard Chat Match
              </Button>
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
                <h2 className="text-2xl font-headline font-bold animate-pulse">Finding a Match...</h2>
                <p className="text-muted-foreground">Connecting you with a compatible vibe</p>
              </div>
            </div>
          </div>
        ) : (
          <ChatInterface 
            partner={partner} 
            sessionId={currentSessionId!}
            onEndChat={() => { setPartner(null); setCurrentSessionId(null); router.replace('/chat'); }} 
            onAddFriend={handleAddFriend}
            onNextMatch={() => handleMatch(mode === 'live')}
          />
        )}
      </main>
    </div>
  );
}

"use client";

import { useState, use, useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { Button } from "@/components/ui/button";
import { useUser, useFirestore } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, query, where, getDocs, limit, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { MessageCircle, Loader2, Video, Sparkles, RefreshCw, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { addDocumentNonBlocking, setDocumentNonBlocking } from "@/firebase/non-blocking-updates";

export default function ChatPage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const unwrappedSearchParams = use(props.searchParams);
  const targetUid = unwrappedSearchParams.uid;
  const initialMsg = unwrappedSearchParams.msg;
  const mode = unwrappedSearchParams.mode;

  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const [partner, setPartner] = useState<any>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    async function fetchMe() {
      if (user && db) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          const data = snap.data();
          setCurrentUserProfile(data);
          if (data.isBlocked) {
            router.replace("/profile");
          }
        }
      }
    }
    fetchMe();
  }, [user, db]);

  useEffect(() => {
    if (targetUid && user && db && !partner && !isMatching && currentUserProfile) {
      initializeDirectChat(targetUid, initialMsg);
    } else if (mode === 'live' && user && db && !partner && !isMatching && currentUserProfile) {
      handleMatch(true);
    }
  }, [targetUid, initialMsg, mode, user, db, partner, isMatching, currentUserProfile]);

  const initializeDirectChat = async (uid: string, msg?: string) => {
    setIsInitializing(true);
    try {
      const userSnap = await getDoc(doc(db, "users", uid));
      if (!userSnap.exists()) {
        toast({ variant: "destructive", title: "User Not Found" });
        return;
      }
      const partnerData = { ...userSnap.data(), id: uid };

      const sessionsRef = collection(db, "chatSessions");
      const q = query(
        sessionsRef,
        where("participants", "array-contains", user!.uid),
        where("isActive", "==", true),
        limit(20)
      );
      
      const sessionSnap = await getDocs(q);
      let sessionId = null;
      
      const existing = sessionSnap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === uid || data.user2Id === uid);
      });

      if (existing) {
        sessionId = existing.id;
      } else {
        const newSession = await addDoc(collection(db, "chatSessions"), {
          user1Id: user!.uid,
          user2Id: uid,
          participants: [user!.uid, uid],
          partnerInfo: {
            username: partnerData.username,
            avatarUrl: partnerData.avatarUrl,
            gender: partnerData.gender
          },
          startTime: serverTimestamp(),
          isActive: true
        });
        sessionId = newSession.id;

        if (msg) {
          addDocumentNonBlocking(collection(db, "chatSessions", sessionId, "messages"), {
            id: Math.random().toString(36).slice(2),
            chatSessionId: sessionId,
            senderId: user!.uid,
            content: msg,
            timestamp: serverTimestamp(),
            type: "text",
            isRead: false,
            chatSessionUser1Id: user!.uid,
            chatSessionUser2Id: uid
          });
        }
      }

      setPartner(partnerData);
      setCurrentSessionId(sessionId);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Connection Error" });
    } finally {
      setIsInitializing(false);
    }
  };

  const handleMatch = async (autoVideo = false) => {
    if (!user || !db || !currentUserProfile) return;
    setIsMatching(true);
    setPartner(null);
    setCurrentSessionId(null);
    
    try {
      const targetGender = currentUserProfile.gender === "Male" ? "Female" : "Male";

      const usersRef = collection(db, "users");
      const q = query(
        usersRef, 
        where("gender", "==", targetGender),
        where("isDemoUser", "==", false),
        limit(50)
      );
      
      const querySnap = await getDocs(q);
      let partnerData: any = null;
      let partnerId: string = "";

      const availablePartners = querySnap.docs.filter(d => d.id !== user.uid);

      if (availablePartners.length > 0) {
        const randomDoc = availablePartners[Math.floor(Math.random() * availablePartners.length)];
        partnerData = randomDoc.data();
        partnerId = randomDoc.id;

        const sessionRef = await addDoc(collection(db, "chatSessions"), {
          user1Id: user.uid,
          user2Id: partnerId,
          participants: [user.uid, partnerId],
          partnerInfo: partnerData,
          startTime: serverTimestamp(),
          isActive: true,
          mode: autoVideo ? 'live' : 'standard'
        });
        
        setPartner({ ...partnerData, id: partnerId });
        setCurrentSessionId(sessionRef.id);
        toast({ title: "Vibe Match!", description: `Connected with ${partnerData.username}` });
      } else {
        toast({ 
          variant: "destructive", 
          title: "Waiting for Vibes", 
          description: `Looking for ${targetGender} vibes... No real users online right now.` 
        });
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "Match Error" });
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
      createdAt: serverTimestamp(),
      lastMessage: "Conversation started",
      lastMessageTime: serverTimestamp()
    }, { merge: true });
    toast({ title: "Friend Added" });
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
        <p className="text-muted-foreground mb-8">Sign in to start matching and connecting with real people.</p>
        <Button onClick={() => router.push("/profile")} size="lg" className="rounded-2xl h-14 px-8 font-bold">
          Sign In / Sign Up
        </Button>
      </div>
    );
  }

  if (currentUserProfile?.isBlocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <ShieldCheck className="w-20 h-20 text-destructive mb-6" />
        <h2 className="text-3xl font-headline font-bold text-destructive mb-4">Account Blocked</h2>
        <p className="text-muted-foreground">Violation of gender rules detected.</p>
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
            <p className="text-muted-foreground font-medium">Connecting to real vibe...</p>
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
              <h1 className="text-4xl font-headline font-bold">Real Live Vibe</h1>
              <p className="text-muted-foreground max-w-xs mx-auto">Full screen video matching. Gender verified, 100% real.</p>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={() => handleMatch(true)} size="lg" className="w-full h-20 text-xl font-bold rounded-3xl shadow-xl shadow-primary/20 gradient-bg border-none">
                <Sparkles className="mr-2 h-6 w-6" />
                Start Real Video Match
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
                <h2 className="text-2xl font-headline font-bold animate-pulse">Searching {currentUserProfile?.gender === 'Male' ? 'Female' : 'Male'} Vibes...</h2>
                <p className="text-muted-foreground">Looking for a real match</p>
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

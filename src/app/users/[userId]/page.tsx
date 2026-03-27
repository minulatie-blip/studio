
"use client";

import { use, useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { useFirestore, useDoc, useMemoFirebase, useUser } from "@/firebase";
import { doc } from "firebase/firestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, Phone, ShieldCheck, ArrowLeft, Loader2, UserPlus, Hand } from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function UserProfilePage(props: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<any>;
}) {
  const params = use(props.params);
  const searchParams = use(props.searchParams);
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const userDocQuery = useMemoFirebase(() => {
    if (!db || !params.userId) return null;
    return doc(db, "users", params.userId);
  }, [db, params.userId]);

  const { data: targetUser, isLoading } = useDoc(userDocQuery);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!targetUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Navbar />
        <h2 className="text-2xl font-headline font-bold mb-4">User Not Found</h2>
        <Button onClick={() => router.back()} className="rounded-xl">Go Back</Button>
      </div>
    );
  }

  const handleChat = () => {
    router.push(`/chat?uid=${targetUser.id}`);
  };

  const handleSayHi = () => {
    router.push(`/chat?uid=${targetUser.id}&msg=Hi! 👋`);
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-xl mx-auto px-6 py-12">
        <Button variant="ghost" onClick={() => router.back()} className="mb-8 rounded-full">
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back
        </Button>

        <div className="relative mb-12 flex flex-col items-center">
          <div className="absolute top-0 left-0 w-full h-32 gradient-bg rounded-3xl opacity-20 blur-3xl" />
          <Avatar className="w-40 h-40 border-8 border-background ring-4 ring-primary/20 shadow-2xl relative">
            <AvatarImage src={targetUser.avatarUrl} className="object-cover" />
            <AvatarFallback className="text-5xl font-headline bg-primary/10 text-primary">
              {targetUser.username?.charAt(0)}
            </AvatarFallback>
            <div className={cn(
              "absolute bottom-4 right-4 w-6 h-6 rounded-full border-4 border-background shadow-lg",
              targetUser.isOnline ? "bg-green-500 online-pulse" : "bg-muted"
            )} />
          </Avatar>
          
          <div className="mt-6 text-center space-y-2">
            <h1 className="text-4xl font-headline font-bold tracking-tight">{targetUser.username}</h1>
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground bg-muted px-3 py-1 rounded-full">
                {targetUser.gender || "Viber"}
              </span>
              {targetUser.isDemoUser && (
                <span className="text-[10px] font-bold uppercase text-primary bg-primary/10 px-2 py-0.5 rounded-full">Bot</span>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6">
          <Card className="rounded-3xl border-none shadow-xl bg-card/50 backdrop-blur-xl overflow-hidden">
            <CardContent className="p-8 space-y-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">About Connection</h3>
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/50">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Phone className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Phone Number</p>
                    {targetUser.isPhonePublic ? (
                      <p className="text-lg font-bold font-mono text-primary">{targetUser.phoneNumber}</p>
                    ) : (
                      <p className="text-sm font-medium text-muted-foreground italic italic opacity-60">Private Profile</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <Button onClick={handleSayHi} variant="secondary" size="lg" className="flex-1 h-16 rounded-2xl font-bold text-lg">
                  <Hand className="mr-2 h-6 w-6" />
                  Say Hi
                </Button>
                <Button onClick={handleChat} size="lg" className="flex-1 h-16 rounded-2xl font-bold text-lg gradient-bg border-none shadow-xl shadow-primary/20">
                  <MessageSquare className="mr-2 h-6 w-6" />
                  Chat Now
                </Button>
              </div>

              {targetUser.id === user?.uid && (
                <Button variant="outline" onClick={() => router.push('/profile')} className="w-full h-12 rounded-xl border-primary/20">
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit My Profile
                </Button>
              )}
            </CardContent>
          </Card>

          <div className="p-6 rounded-3xl border border-dashed border-muted-foreground/20 flex flex-col items-center text-center space-y-3">
             <ShieldCheck className="w-8 h-8 text-muted-foreground opacity-50" />
             <p className="text-xs text-muted-foreground">This user's identity is verified by VibeConnect AI. Chat safely and respect the vibe.</p>
          </div>
        </div>
      </main>
    </div>
  );
}

import { Edit2 } from "lucide-react";

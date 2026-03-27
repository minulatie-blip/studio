"use client";

import { use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { MessageCircle, Sparkles, Zap, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { useLocalUser } from "@/hooks/use-local-user";
import { useRouter } from "next/navigation";

export default function Home(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const _searchParams = use(props.searchParams);
  const { user } = useLocalUser();
  const router = useRouter();

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pt-20">
      <Navbar />
      
      <main className="max-w-4xl mx-auto px-6 py-12 flex flex-col items-center text-center">
        <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm animate-bounce">
          <Sparkles className="w-4 h-4" />
          <span>New connections are waiting</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-headline font-bold mb-6 tracking-tight leading-tight">
          Find Your Next <br />
          <span className="text-primary italic">Great Connection</span>
        </h1>
        
        <p className="text-xl text-muted-foreground mb-10 max-w-2xl leading-relaxed">
          The modern platform to chat randomly, meet new people, and grow your friend list instantly with VibeConnect.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Button 
            size="lg" 
            className="h-16 px-10 text-lg font-bold rounded-2xl shadow-xl shadow-primary/20 transition-transform active:scale-95"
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
            <Link href={user ? "/profile" : "/profile"}>
              {user ? "View My Profile" : "Create Profile"}
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 text-left w-full">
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

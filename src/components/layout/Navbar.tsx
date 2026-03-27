"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, User, Users, Home } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Home", icon: Home, href: "/" },
  { label: "Chat", icon: MessageCircle, href: "/chat" },
  { label: "Friends", icon: Users, href: "/friends" },
  { label: "Profile", icon: User, href: "/profile" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-t md:top-0 md:bottom-auto md:border-t-0 md:border-b py-2 px-4">
      <div className="max-w-4xl mx-auto flex justify-around items-center h-14">
        <Link href="/" className="hidden md:flex items-center gap-2 mr-auto">
          <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center text-white font-headline font-bold text-xl">V</div>
          <span className="font-headline font-bold text-xl tracking-tight text-primary">VibeConnect</span>
        </Link>
        
        <div className="flex flex-1 justify-around md:justify-end md:gap-8 items-center max-w-lg">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col md:flex-row items-center gap-1 transition-all group",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
                )}
              >
                <div className={cn(
                  "p-2 rounded-xl transition-all",
                  isActive ? "bg-primary/10" : "group-hover:bg-primary/5"
                )}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] md:text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
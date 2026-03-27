
"use client";

import { useState, useEffect, use, useRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { useUser, useFirestore, useAuth } from "@/firebase";
import { doc, getDoc, serverTimestamp } from "firebase/firestore";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Edit2, LogOut, RefreshCw, Mail, Lock, Phone, Upload, Image as ImageIcon, Globe, ShieldCheck } from "lucide-react";
import { generateUserProfileAvatar } from "@/ai/flows/generate-user-profile-avatar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { useRouter } from "next/navigation";

type Gender = "Male" | "Female" | "Other";

export default function ProfilePage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const unwrappedParams = use(props.params);
  const unwrappedSearchParams = use(props.searchParams);
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  
  const [profile, setProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAuthMode, setIsAuthMode] = useState<"login" | "signup">("login");
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [editName, setEditName] = useState("");
  const [editGender, setEditGender] = useState<Gender>("Other");
  const [editPhone, setEditPhone] = useState("");
  const [editIsPhonePublic, setEditIsPhonePublic] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function fetchProfile() {
      if (user && db) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setProfile(data);
          setEditName(data.username || "");
          setEditGender(data.gender || "Other");
          setEditPhone(data.phoneNumber || "");
          setEditIsPhonePublic(data.isPhonePublic || false);
        } else {
          setIsEditing(true);
        }
      }
    }
    fetchProfile();
  }, [user, db]);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_SIZE = 150;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Failed to get canvas context"));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.4);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user || !db) return;

    setIsLoading(true);
    try {
      const lowQualityDataUrl = await compressImage(file);
      const userRef = doc(db, "users", user.uid);
      
      setDocumentNonBlocking(userRef, {
        id: user.uid,
        avatarUrl: lowQualityDataUrl,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      setProfile((prev: any) => ({ ...prev, avatarUrl: lowQualityDataUrl }));
      toast({ title: "Photo Uploaded", description: "Profile picture updated successfully." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Upload Error" });
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAuth = async () => {
    setIsLoading(true);
    try {
      if (isAuthMode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
        toast({ title: "Logged In" });
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const userId = userCredential.user.uid;
        const tempName = "Viber_" + userId.slice(0, 4);
        const avatarResult = await generateUserProfileAvatar({ username: tempName, gender: "Other" });
        
        const newProfile = {
          id: userId,
          username: tempName,
          gender: "Other",
          avatarUrl: avatarResult.avatarDataUri,
          isOnline: true,
          isDemoUser: false,
          phoneNumber: "",
          isPhonePublic: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        setDocumentNonBlocking(doc(db, "users", userId), newProfile, { merge: true });
        setProfile(newProfile);
        toast({ title: "Account Created", description: "Welcome to VibeConnect!" });
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "Auth Error", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user || !db) return;
    setIsLoading(true);
    try {
      const docRef = doc(db, "users", user.uid);
      const updates = {
        id: user.uid,
        username: editName,
        gender: editGender,
        phoneNumber: editPhone,
        isPhonePublic: editIsPhonePublic,
        updatedAt: serverTimestamp(),
      };
      
      setDocumentNonBlocking(docRef, updates, { merge: true });
      
      setProfile((prev: any) => ({ ...prev, ...updates }));
      setIsEditing(false);
      toast({ title: "Profile Updated" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshAvatar = async () => {
    if (!user || !db || !profile) return;
    setIsLoading(true);
    try {
      const avatarResult = await generateUserProfileAvatar({ 
        username: profile.username, 
        gender: profile.gender 
      });
      
      const userRef = doc(db, "users", user.uid);
      setDocumentNonBlocking(userRef, { 
        id: user.uid,
        avatarUrl: avatarResult.avatarDataUri,
        updatedAt: serverTimestamp()
      }, { merge: true });
      
      setProfile((prev: any) => ({ ...prev, avatarUrl: avatarResult.avatarDataUri }));
      toast({ title: "Avatar Refreshed" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Avatar Error" });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <Navbar />
        <Card className="w-full max-w-md p-8 space-y-6 rounded-3xl border-2 border-primary/20 bg-card/50 backdrop-blur-xl">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-headline font-bold">{isAuthMode === "login" ? "Welcome Back" : "Join VibeConnect"}</h2>
            <p className="text-muted-foreground">Real connections, real vibes.</p>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="email" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-12 rounded-xl" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 h-12 rounded-xl" />
              </div>
            </div>
            <Button onClick={handleAuth} disabled={isLoading} size="lg" className="w-full h-14 font-bold rounded-2xl gradient-bg border-none">
              {isLoading ? <RefreshCw className="animate-spin w-5 h-5" /> : (isAuthMode === "login" ? "Login" : "Sign Up")}
            </Button>
            <Button variant="ghost" onClick={() => setIsAuthMode(isAuthMode === "login" ? "signup" : "login")} className="w-full rounded-xl">
              {isAuthMode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (profile?.isBlocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <ShieldCheck className="w-20 h-20 text-destructive mb-6" />
        <h2 className="text-3xl font-headline font-bold text-destructive mb-4">Account Blocked</h2>
        <p className="text-muted-foreground mb-8">System detection identified a policy violation.</p>
        <Button variant="outline" onClick={() => signOut(auth)} className="rounded-xl">Sign Out</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-xl mx-auto px-6 py-12">
        <div className="mb-12 flex flex-col items-center text-center">
          <div className="relative mb-6 group">
            <Avatar className="w-32 h-32 border-4 border-primary ring-4 ring-primary/20 shadow-2xl transition-transform group-hover:scale-105 duration-300">
              <AvatarImage src={profile?.avatarUrl} className="object-cover" />
              <AvatarFallback className="bg-primary/10 text-primary text-4xl font-headline">
                {profile?.username?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="absolute bottom-0 right-0 flex gap-1">
              <Button 
                size="icon" 
                className="rounded-full w-10 h-10 shadow-lg bg-background border hover:bg-muted text-foreground"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
              >
                <Upload className="w-4 h-4" />
              </Button>
              <Button 
                size="icon" 
                className="rounded-full w-10 h-10 shadow-lg gradient-bg border-none"
                onClick={handleRefreshAvatar}
                disabled={isLoading}
              >
                <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
              </Button>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileUpload}
            />
          </div>
          <h1 className="text-4xl font-headline font-bold tracking-tight mb-2">
            {profile?.username}
          </h1>
          <p className="text-primary font-mono font-medium opacity-70">#{user.uid.slice(0, 8)}</p>
        </div>

        <Card className="rounded-3xl border-none shadow-2xl bg-card/40 backdrop-blur-xl overflow-hidden">
          <div className="h-32 gradient-bg opacity-80" />
          <CardContent className="-mt-12 p-8 pt-0">
            <div className="bg-card/80 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-border/50 space-y-8">
              <div className="flex justify-between items-center">
                <CardTitle className="font-headline text-2xl">Vibe Profile</CardTitle>
                <Button variant="ghost" onClick={() => setIsEditing(!isEditing)} className="rounded-xl">
                  {isEditing ? "Cancel" : <Edit2 className="w-4 h-4 mr-2" />}
                  {!isEditing && "Edit Settings"}
                </Button>
              </div>

              <div className="grid gap-6">
                <div className="space-y-2">
                  <Label className="text-muted-foreground text-[10px] uppercase tracking-widest font-bold">Display Name</Label>
                  {isEditing ? (
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-12 rounded-xl text-lg bg-muted/20" />
                  ) : (
                    <p className="text-xl font-medium">{profile?.username}</p>
                  )}
                </div>

                <div className="space-y-4">
                  <Label className="text-muted-foreground text-[10px] uppercase tracking-widest font-bold">Your Vibe</Label>
                  {isEditing ? (
                    <RadioGroup value={editGender} onValueChange={(v) => setEditGender(v as Gender)} className="flex flex-wrap gap-4">
                      {["Male", "Female", "Other"].map((g) => (
                        <div key={g} className="flex items-center space-x-2 bg-muted/40 p-3 px-4 rounded-xl cursor-pointer hover:bg-muted/60 transition-colors">
                          <RadioGroupItem value={g} id={g} />
                          <Label htmlFor={g} className="cursor-pointer font-medium">{g}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : (
                    <p className="text-xl font-medium">{profile?.gender}</p>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-muted-foreground text-[10px] uppercase tracking-widest font-bold">Phone Connection</Label>
                    {isEditing && (
                      <div className="flex items-center gap-2">
                        <Globe className={cn("w-3 h-3", editIsPhonePublic ? "text-primary" : "text-muted-foreground")} />
                        <span className="text-[10px] font-bold uppercase">{editIsPhonePublic ? "Public" : "Private"}</span>
                        <Switch 
                          checked={editIsPhonePublic} 
                          onCheckedChange={setEditIsPhonePublic}
                          className="data-[state=checked]:bg-primary"
                        />
                      </div>
                    )}
                  </div>
                  {isEditing ? (
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="+1 234 567 890" className="pl-10 h-12 rounded-xl bg-muted/20" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <p className="text-xl font-medium">{profile?.phoneNumber || "Not provided"}</p>
                      {profile?.isPhonePublic ? (
                        <span className="bg-green-500/10 text-green-500 text-[10px] px-2 py-0.5 rounded-full font-bold border border-green-500/20">PUBLIC</span>
                      ) : (
                        <span className="bg-muted text-muted-foreground text-[10px] px-2 py-0.5 rounded-full font-bold border">PRIVATE</span>
                      )}
                    </div>
                  )}
                </div>

                <Button 
                  onClick={() => router.push(`/users/${user.uid}`)}
                  variant="outline"
                  className="w-full h-12 rounded-xl border-primary/20 hover:bg-primary/5 text-primary"
                >
                  <Globe className="w-4 h-4 mr-2" />
                  View Public Profile
                </Button>

                {isEditing && (
                  <Button 
                    onClick={handleSaveProfile} 
                    className="w-full h-14 text-lg font-bold rounded-2xl mt-4 gradient-bg border-none shadow-xl shadow-primary/20"
                    disabled={isLoading}
                  >
                    {isLoading ? "Saving..." : "Update Everything"}
                  </Button>
                )}
              </div>
            </div>
            
            <div className="mt-8 flex justify-center">
              <Button variant="ghost" className="text-destructive hover:bg-destructive/10 rounded-xl" onClick={() => signOut(auth)}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

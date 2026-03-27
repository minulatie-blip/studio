
"use client";

import { useState, useEffect, use, useRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { useUser, useFirestore, useAuth } from "@/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Edit2, Save, LogOut, RefreshCw, User, Mail, Lock, Phone, Upload, Image as ImageIcon } from "lucide-react";
import { generateUserProfileAvatar } from "@/ai/flows/generate-user-profile-avatar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates";

type Gender = "Male" | "Female" | "Other";

export default function ProfilePage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  
  const [profile, setProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAuthMode, setIsAuthMode] = useState<"login" | "signup">("login");
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [editName, setEditName] = useState("");
  const [editGender, setEditGender] = useState<Gender>("Other");
  const [editPhone, setEditPhone] = useState("");
  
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
          setEditName(data.username);
          setEditGender(data.gender);
          setEditPhone(data.phoneNumber || "");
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
          const MAX_SIZE = 150; // Optimized for low load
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
        img.onerror = () => reject(new Error("Failed to load image for processing"));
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
      
      // Fixed: Include 'id' field required by security rules during potential 'create' on setDoc
      setDocumentNonBlocking(userRef, {
        id: user.uid,
        avatarUrl: lowQualityDataUrl,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      setProfile((prev: any) => ({ ...prev, avatarUrl: lowQualityDataUrl }));
      toast({ title: "Photo Uploaded", description: "Low-quality version saved to save load." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Upload Error", description: "Failed to process image." });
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
        toast({ title: "Logged In", description: "Welcome back!" });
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
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        await setDoc(doc(db, "users", userId), newProfile);
        setProfile(newProfile);
        toast({ title: "Account Created", description: "Profile initialized with AI avatar." });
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
        id: user.uid, // Mandatory for security rules
        username: editName,
        gender: editGender,
        phoneNumber: editPhone,
        updatedAt: serverTimestamp(),
      };
      
      // Using setDocumentNonBlocking with merge: true is safer for "upsert"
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
      // Using setDocumentNonBlocking with merge: true is safer for "upsert"
      setDocumentNonBlocking(userRef, { 
        id: user.uid, // Mandatory for security rules
        avatarUrl: avatarResult.avatarDataUri,
        updatedAt: serverTimestamp()
      }, { merge: true });
      
      setProfile((prev: any) => ({ ...prev, avatarUrl: avatarResult.avatarDataUri }));
      toast({ title: "Avatar Refreshed" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Avatar Error", description: "Failed to generate new avatar." });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading) return null;

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <Navbar />
        <Card className="w-full max-w-md p-8 space-y-6 rounded-3xl border-2 border-primary/20">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-headline font-bold">{isAuthMode === "login" ? "Welcome Back" : "Join VibeConnect"}</h2>
            <p className="text-muted-foreground">Real connections, AI powered profiles.</p>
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
            <Button onClick={handleAuth} disabled={isLoading} size="lg" className="w-full h-14 font-bold rounded-2xl">
              {isLoading ? <RefreshCw className="animate-spin w-5 h-5" /> : (isAuthMode === "login" ? "Login" : "Sign Up")}
            </Button>
            <Button variant="ghost" onClick={() => setIsAuthMode(isAuthMode === "login" ? "signup" : "login")} className="w-full">
              {isAuthMode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 md:pt-20">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-12 flex flex-col items-center text-center">
          <div className="relative mb-6">
            <Avatar className="w-32 h-32 border-4 border-primary ring-4 ring-primary/20">
              <AvatarImage src={profile?.avatarUrl} />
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
                title="Upload Photo"
              >
                <Upload className="w-4 h-4" />
              </Button>
              <Button 
                size="icon" 
                className="rounded-full w-10 h-10 shadow-lg"
                onClick={handleRefreshAvatar}
                disabled={isLoading}
                title="AI Generate Avatar"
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
          <p className="text-primary font-mono font-medium">#{user.uid.slice(0, 8)}</p>
        </div>

        <Card className="rounded-3xl border-none shadow-2xl shadow-primary/5 overflow-hidden">
          <div className="h-32 gradient-bg" />
          <CardContent className="-mt-12 p-8 pt-0">
            <div className="bg-card rounded-2xl p-6 shadow-sm border space-y-8">
              <div className="flex justify-between items-center">
                <CardTitle className="font-headline text-2xl">Profile Settings</CardTitle>
                <Button variant="ghost" onClick={() => setIsEditing(!isEditing)} className="rounded-xl">
                  {isEditing ? <ImageIcon className="w-4 h-4 mr-2" /> : <Edit2 className="w-4 h-4 mr-2" />}
                  {isEditing ? "Cancel" : "Edit Profile"}
                </Button>
              </div>

              <div className="grid gap-6">
                <div className="space-y-2">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Username</Label>
                  {isEditing ? (
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-12 rounded-xl text-lg" />
                  ) : (
                    <p className="text-xl font-medium">{profile?.username}</p>
                  )}
                </div>

                <div className="space-y-4">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Gender</Label>
                  {isEditing ? (
                    <RadioGroup value={editGender} onValueChange={(v) => setEditGender(v as Gender)} className="flex flex-wrap gap-4">
                      {["Male", "Female", "Other"].map((g) => (
                        <div key={g} className="flex items-center space-x-2 bg-muted/50 p-3 px-4 rounded-xl cursor-pointer hover:bg-muted transition-colors">
                          <RadioGroupItem value={g} id={g} />
                          <Label htmlFor={g} className="cursor-pointer font-medium">{g}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : (
                    <p className="text-xl font-medium">{profile?.gender}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Phone Number</Label>
                  {isEditing ? (
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="+1 234 567 890" className="pl-10 h-12 rounded-xl" />
                    </div>
                  ) : (
                    <p className="text-xl font-medium">{profile?.phoneNumber || "Not provided"}</p>
                  )}
                </div>

                {isEditing && (
                  <Button 
                    onClick={handleSaveProfile} 
                    className="w-full h-14 text-lg font-bold rounded-2xl mt-4"
                    disabled={isLoading}
                  >
                    {isLoading ? "Saving..." : "Save Profile"}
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

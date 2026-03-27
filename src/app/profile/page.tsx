"use client";

import { useState, useEffect, use } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { useLocalUser, UserProfile, Gender } from "@/hooks/use-local-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Edit2, Save, Trash2, Camera, RefreshCw, User } from "lucide-react";
import { generateUserProfileAvatar } from "@/ai/flows/generate-user-profile-avatar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function ProfilePage(props: {
  params: Promise<any>;
  searchParams: Promise<any>;
}) {
  const _params = use(props.params);
  const _searchParams = use(props.searchParams);
  const { user, saveUser, logout, loading } = useLocalUser();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editGender, setEditGender] = useState<Gender>("Other");
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      setEditName(user.username);
      setEditGender(user.gender);
    }
  }, [user]);

  if (loading) return null;

  const handleCreateProfile = async () => {
    setIsGenerating(true);
    try {
      const id = Math.floor(1000000 + Math.random() * 9000000).toString();
      const name = editName || "Viber" + id.slice(-4);
      const gender = editGender;
      
      const avatarResult = await generateUserProfileAvatar({ username: name, gender });
      
      const newUser: UserProfile = {
        id,
        username: name,
        gender,
        avatarUrl: avatarResult.avatarDataUri,
      };
      
      saveUser(newUser);
      setIsEditing(false);
      toast({ title: "Profile Created!", description: "Welcome to VibeConnect." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to generate avatar." });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateAvatar = async () => {
    if (!user) return;
    setIsGenerating(true);
    try {
      const avatarResult = await generateUserProfileAvatar({ 
        username: user.username, 
        gender: user.gender 
      });
      saveUser({ ...user, avatarUrl: avatarResult.avatarDataUri });
      toast({ title: "Avatar Updated", description: "Your new AI avatar is ready." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to update avatar." });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveEdit = () => {
    if (user) {
      saveUser({ ...user, username: editName, gender: editGender });
      setIsEditing(false);
      toast({ title: "Profile Saved" });
    }
  };

  if (!user && !isEditing) {
    return (
      <div className="min-h-screen pb-20 md:pt-20 flex flex-col items-center justify-center px-4">
        <Navbar />
        <Card className="w-full max-w-md p-8 text-center space-y-6 rounded-3xl border-2 border-primary/20">
          <div className="w-20 h-20 rounded-full gradient-bg mx-auto flex items-center justify-center text-white">
            <User className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-headline font-bold">Welcome Viber</h2>
            <p className="text-muted-foreground">Setup your profile to start chatting online.</p>
          </div>
          <Button onClick={() => setIsEditing(true)} size="lg" className="w-full h-14 text-lg font-bold rounded-2xl">
            Get Started
          </Button>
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
              <AvatarImage src={user?.avatarUrl} />
              <AvatarFallback className="bg-primary/10 text-primary text-4xl font-headline">
                {user?.username?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            {!isEditing && (
              <Button 
                size="icon" 
                className="absolute bottom-0 right-0 rounded-full w-10 h-10 shadow-lg"
                onClick={handleUpdateAvatar}
                disabled={isGenerating}
              >
                <RefreshCw className={cn("w-5 h-5", isGenerating && "animate-spin")} />
              </Button>
            )}
          </div>
          <h1 className="text-4xl font-headline font-bold tracking-tight mb-2">
            {user?.username || "Your Profile"}
          </h1>
          <p className="text-primary font-mono font-medium">ID: #{user?.id}</p>
        </div>

        <Card className="rounded-3xl border-none shadow-2xl shadow-primary/5 overflow-hidden">
          <div className="h-32 gradient-bg" />
          <CardContent className="-mt-12 p-8 pt-0">
            <div className="bg-card rounded-2xl p-6 shadow-sm border space-y-8">
              <div className="flex justify-between items-center">
                <CardTitle className="font-headline text-2xl">Profile Details</CardTitle>
                <Button variant="ghost" onClick={() => setIsEditing(!isEditing)} className="rounded-xl">
                  {isEditing ? <Save className="w-4 h-4 mr-2" /> : <Edit2 className="w-4 h-4 mr-2" />}
                  {isEditing ? "Cancel" : "Edit Profile"}
                </Button>
              </div>

              <div className="grid gap-6">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Username</Label>
                  {isEditing ? (
                    <Input 
                      id="username" 
                      value={editName} 
                      onChange={(e) => setEditName(e.target.value)} 
                      className="h-12 rounded-xl text-lg focus-visible:ring-primary"
                    />
                  ) : (
                    <p className="text-xl font-medium">{user?.username}</p>
                  )}
                </div>

                <div className="space-y-4">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Gender</Label>
                  {isEditing ? (
                    <RadioGroup value={editGender} onValueChange={(v) => setEditGender(v as Gender)} className="flex gap-4">
                      {["Male", "Female", "Other"].map((g) => (
                        <div key={g} className="flex items-center space-x-2 bg-muted/50 p-3 px-4 rounded-xl cursor-pointer hover:bg-muted transition-colors">
                          <RadioGroupItem value={g} id={g} />
                          <Label htmlFor={g} className="cursor-pointer font-medium">{g}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : (
                    <p className="text-xl font-medium">{user?.gender}</p>
                  )}
                </div>

                {isEditing && (
                  <Button 
                    onClick={user ? handleSaveEdit : handleCreateProfile} 
                    className="w-full h-14 text-lg font-bold rounded-2xl mt-4"
                    disabled={isGenerating}
                  >
                    {isGenerating ? "Generating..." : (user ? "Save Changes" : "Create Profile")}
                  </Button>
                )}
              </div>
            </div>
            
            {user && (
              <div className="mt-8 flex justify-center">
                <Button variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl" onClick={logout}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Logout and Clear Data
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

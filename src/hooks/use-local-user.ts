"use client";

import { useState, useEffect } from "react";

export type Gender = "Male" | "Female" | "Other";

export interface UserProfile {
  id: string;
  username: string;
  gender: Gender;
  avatarUrl: string;
}

export function useLocalUser() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("vibeconnect_user");
    if (saved) {
      setUser(JSON.parse(saved));
    }
    setLoading(false);
  }, []);

  const saveUser = (newUser: UserProfile) => {
    localStorage.setItem("vibeconnect_user", JSON.stringify(newUser));
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem("vibeconnect_user");
    setUser(null);
  };

  return { user, saveUser, logout, loading };
}
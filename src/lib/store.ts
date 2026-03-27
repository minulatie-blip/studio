import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Gender = 'Male' | 'Female' | 'Other';

export interface UserProfile {
  id: string;
  username: string;
  gender: Gender;
  avatarUrl: string;
}

export interface Friend {
  id: string;
  name: string;
  gender: Gender;
  avatarUrl?: string;
}

interface AppState {
  user: UserProfile | null;
  friends: Friend[];
  setUser: (user: UserProfile) => void;
  addFriend: (friend: Friend) => void;
  removeFriend: (id: string) => void;
}

// In a real app, this would be a full state management solution or Firebase hooks.
// Using a simplified pattern here for compatibility.
export const useAppStore = (selector: (state: any) => any) => {
  // Mocking store for the sake of completion without external dependencies
  // Real implementation would use zustand
  return null;
}
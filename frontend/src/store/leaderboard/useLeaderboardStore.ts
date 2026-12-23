import { create } from "zustand";
import type { CharacterLook } from "../../components/character/pieces";

export interface LeaderboardUser {
	id: number;
	look: CharacterLook;
	username: string;
	level: number;
	total_xp: number;
}

interface LeaderboardState {
	users: LeaderboardUser[];
	setUsers: (users: LeaderboardUser[]) => void;
}

export const useLeaderboardStore = create<LeaderboardState>((set) => ({
	users: [],
	setUsers: (users) => set({ users }),
}));

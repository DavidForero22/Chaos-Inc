// types/user.ts

import type { CharacterLook } from "../components/character/pieces";

/**
 * Tipado de un logro desbloqueado por el usuario
 */
export interface UserAchievement {
	id: string;
	unlockedAt: string;
}

export interface SocialAccountInfo {
	provider: string;
}

export interface FriendSummary {
	id: number;
	username: string;
	look: CharacterLook;
	totalXp: number;
}

export interface FriendRequest {
	id: number;
	status: "pending" | "accepted";
	direction: "sent" | "received";
	createdAt: string;
	user: FriendSummary;
}

export interface UserRecord {
	id: number;
	username: string;
	/** Solo en la cuenta propia o para la administración */
	hasPassword?: boolean;
	email?: string;
	role?: string;
	look: CharacterLook;
	socialAccounts?: SocialAccountInfo[];
	isGuest: boolean;
	joinedAt: string;
	achievements?: UserAchievement[];
	totalXp?: number;
	/** Solo en la cuenta propia o para la administración */
	coins?: number;
	friends?: FriendSummary[];
	lastSeenAt?: string | null;
	suspension?: { since: string | null; until: string | null; reason: string | null };
}

// src/store/auth/useAuthStore.ts

import { create } from "zustand";
import type { CharacterLook } from "../../components/character/pieces.ts";
import type { UserAchievement, SocialAccountInfo } from "../../types/user.ts";

interface AuthState {
	id: string | null;
	user: string | null;
	look: CharacterLook | null;
	isGuest: boolean;
	role: string | null;
	socialAccounts: SocialAccountInfo[] | null;
	joinedAt: string | null;
	achievements: UserAchievement[] | null;
	setAuth: (
		id: string | null,
		user: string,
		look?: CharacterLook | null,
		isGuest?: boolean,
		role?: string,
		socialAccounts?: SocialAccountInfo[] | null,
		joinedAt?: string | null,
		achievements?: UserAchievement[] | null,
	) => void;
	setLook: (look: CharacterLook) => void;
	logout: () => void;
}

// Helper seguro para entornos SSR / Tests (evita crashes si 'window' no existe)
const getSafeStorage = (key: string): string | null => {
	if (typeof window !== "undefined") {
		return localStorage.getItem(key);
	}
	return null;
};

const getSafeJSON = <T>(key: string): T | null => {
	try {
		const raw = getSafeStorage(key);
		return raw ? (JSON.parse(raw) as T) : null;
	} catch {
		return null;
	}
};

export const useAuthStore = create<AuthState>((set) => ({
	id: (getSafeStorage("userId")) || null,
	user: getSafeStorage("user"),
	look: getSafeJSON<CharacterLook>("look"),
	isGuest: getSafeStorage("isGuest") === "true",
	role: getSafeStorage("role"),
	socialAccounts: getSafeJSON<SocialAccountInfo[]>("socialAccounts"),
	joinedAt: getSafeStorage("joinedAt"),
	achievements: getSafeJSON<UserAchievement[]>("achievements"),

	setAuth: (
		id,
		user,
		look = null,
		isGuest = false,
		role = "user",
		socialAccounts = null,
		joinedAt = null,
		achievements = null,
	) => {
		if (typeof window !== "undefined") {
			localStorage.setItem("userId", String(id));
			localStorage.setItem("user", user);

			if (look) localStorage.setItem("look", JSON.stringify(look));
			else localStorage.removeItem("look");

			localStorage.setItem("isGuest", String(isGuest));
			localStorage.setItem("role", role ?? "user");

			if (socialAccounts)
				localStorage.setItem("socialAccounts", JSON.stringify(socialAccounts));
			else localStorage.removeItem("socialAccounts");

			if (joinedAt) localStorage.setItem("joinedAt", joinedAt);
			else localStorage.removeItem("joinedAt");

			if (achievements)
				localStorage.setItem("achievements", JSON.stringify(achievements));
			else localStorage.removeItem("achievements");
		}
		set({
			// El servidor lo manda como número y aquí siempre es texto: si cambiara de tipo al
			// confirmar la sesión, la partida creería que eres otro y volvería a entrar en la sala
			id: id === null ? null : String(id),
			user,
			look,
			isGuest,
			role,
			socialAccounts,
			joinedAt,
			achievements,
		});
	},

	setLook: (look) => {
		if (typeof window !== "undefined") {
			localStorage.setItem("look", JSON.stringify(look));
		}
		set({ look });
	},

	logout: () => {
		if (typeof window !== "undefined") {
			localStorage.removeItem("userId");
			localStorage.removeItem("user");
			localStorage.removeItem("look");
			localStorage.removeItem("isGuest");
			localStorage.removeItem("role");
			localStorage.removeItem("socialAccounts");
			localStorage.removeItem("joinedAt");
			localStorage.removeItem("achievements");
		}
		set({
			id: null,
			user: null,
			look: null,
			isGuest: false,
			role: null,
			socialAccounts: null,
			joinedAt: null,
			achievements: null,
		});
	},
}));

// Sincronización entre múltiples pestañas
if (typeof window !== "undefined") {
	window.addEventListener("storage", (event) => {
		// Si el evento afecta a variables de autenticación, sincronizar el estado de Zustand
		if (
			event.key === "user" ||
			event.key === "look" ||
			event.key === "isGuest" ||
			event.key === "role" ||
			event.key === "socialAccounts" ||
			event.key === "joinedAt" ||
			event.key === "achievements"
		) {
			useAuthStore.setState({
				user: getSafeStorage("user"),
				look: getSafeJSON<CharacterLook>("look"),
				isGuest: getSafeStorage("isGuest") === "true",
				role: getSafeStorage("role"),
				socialAccounts: getSafeJSON<SocialAccountInfo[]>("socialAccounts"),
				joinedAt: getSafeStorage("joinedAt"),
				achievements: getSafeJSON<UserAchievement[]>("achievements"),
			});
		}
	});
}

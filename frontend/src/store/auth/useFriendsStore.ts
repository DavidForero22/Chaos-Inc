// src/store/friends/useFriendsStore.ts

import { create } from "zustand";
import { announceAchievements } from "../ui/useAchievementNotificationStore";
import api, { getCsrfCookie } from "../../api/axios";
import type { FriendSummary, FriendRequest } from "../../types/user";
import { t } from "../../i18n";

interface FriendsState {
	// Datos
	friends: FriendSummary[];
	pendingReceived: FriendRequest[];
	pendingSent: FriendRequest[];

	// UI
	isLoading: boolean;
	error: string | null;

	// Acciones
	fetchFriends: () => Promise<void>;
	fetchPendingReceived: () => Promise<void>;
	fetchPendingSent: () => Promise<void>;
	sendRequest: (userId: number) => Promise<boolean>;
	acceptRequest: (userId: number) => Promise<boolean>;
	rejectRequest: (userId: number) => Promise<boolean>;
	removeFriend: (userId: number) => Promise<boolean>;
	clearError: () => void;
}

export const useFriendsStore = create<FriendsState>((set, get) => ({
	friends: [],
	pendingReceived: [],
	pendingSent: [],
	isLoading: false,
	error: null,

	fetchFriends: async () => {
		set({ isLoading: true, error: null });
		try {
			const { data } = await api.get("/friends", { hideLoader: true } as any);
			set({ friends: data.data, isLoading: false });
		} catch (err: any) {
			set({
				error: err.response?.data?.message || t("profile:useFriendsStore.errorAlCargarAmigos"),
				isLoading: false,
			});
		}
	},

	fetchPendingReceived: async () => {
		set({ isLoading: true, error: null });
		try {
			const { data } = await api.get("/friends/pending", { hideLoader: true } as any);
			set({ pendingReceived: data.data, isLoading: false });
		} catch (err: any) {
			set({
				error:
					err.response?.data?.message ||
					t("profile:useFriendsStore.errorAlCargarSolicitudes"),
				isLoading: false,
			});
		}
	},

	fetchPendingSent: async () => {
		set({ isLoading: true, error: null });
		try {
			const { data } = await api.get("/friends/sent", { hideLoader: true } as any);
			set({ pendingSent: data.data, isLoading: false });
		} catch (err: any) {
			set({
				error:
					err.response?.data?.message || t("profile:useFriendsStore.errorAlCargarSolicitudesEnviadas"),
				isLoading: false,
			});
		}
	},

	sendRequest: async (userId: number) => {
		set({ isLoading: true, error: null });
		try {
			await getCsrfCookie();
			await api.post(`/friends/${userId}/request`);
			// Refrescar las listas para tener todo actualizado
			await get().fetchPendingSent();
			await get().fetchPendingReceived();
			set({ isLoading: false });
			return true;
		} catch (err: any) {
			set({
				error: err.response?.data?.message || t("profile:useFriendsStore.errorAlEnviarSolicitud"),
				isLoading: false,
			});
			return false;
		}
	},

	acceptRequest: async (userId: number) => {
		set({ isLoading: true, error: null });
		try {
			await getCsrfCookie();
			const res = await api.post(`/friends/${userId}/accept`);
			announceAchievements(res.data?.newAchievements);
			await get().fetchFriends();
			await get().fetchPendingReceived();
			await get().fetchPendingSent();
			set({ isLoading: false });
			return true;
		} catch (err: any) {
			set({
				error: err.response?.data?.message || t("profile:useFriendsStore.errorAlAceptarSolicitud"),
				isLoading: false,
			});
			return false;
		}
	},

	rejectRequest: async (userId: number) => {
		set({ isLoading: true, error: null });
		try {
			await getCsrfCookie();
			await api.post(`/friends/${userId}/reject`);
			await get().fetchPendingReceived();
			set({ isLoading: false });
			return true;
		} catch (err: any) {
			set({
				error: err.response?.data?.message || t("profile:useFriendsStore.errorAlRechazarSolicitud"),
				isLoading: false,
			});
			return false;
		}
	},

	removeFriend: async (userId: number) => {
		set({ isLoading: true, error: null });
		try {
			await getCsrfCookie();
			await api.delete(`/friends/${userId}`);
			await get().fetchFriends();
			await get().fetchPendingSent(); // por si cancela una solicitud enviada
			set({ isLoading: false });
			return true;
		} catch (err: any) {
			set({
				error: err.response?.data?.message || t("profile:useFriendsStore.errorAlEliminarAmigo"),
				isLoading: false,
			});
			return false;
		}
	},

	clearError: () => set({ error: null }),
}));

import api from "../../api/axios";
import { announceAchievements } from "../ui/useAchievementNotificationStore";
import { useAuthStore } from "../auth/useAuthStore";
import { useToastStore } from "../ui/useToastStore";
import type { ProfileStore } from "./profileStoreTypes";
import { t } from "../../i18n";

/** Amistades con una petición en marcha: un doble clic no la repite */
const answering = new Set<string | number>();

export const createProfileActions = (
	set: (
		partial:
			| Partial<ProfileStore>
			| ((state: ProfileStore) => Partial<ProfileStore>),
	) => void,
	get: () => ProfileStore,
): Partial<ProfileStore> => ({
	// ---------- setters ----------
	setActiveTab: (tab) => set({ activeTab: tab }),
	setShowUnlinkModal: (v) => set({ showUnlinkModal: v }),
	setShowFriendRequestsModal: (v) => set({ showFriendRequestsModal: v }),
	setShowRemoveFriendModal: (v) => set({ showRemoveFriendModal: v }),
	setShowForcePasswordModal: (v) => set({ showForcePasswordModal: v }),
	setProviderToUnlink: (p) => set({ providerToUnlink: p }),
	setUnlinkPassword: (p) => set({ unlinkPassword: p }),
	setUnlinkPasswordError: (e) => set({ unlinkPasswordError: e }),
	setShowGalleryModal: (v) => set({ showGalleryModal: v }),

	// ---- cuentas vinculadas ----
	handleProviderClick: (provider: string, isLinked: boolean) => {
		const { notMyProfile } = get();
		if (notMyProfile) return;

		if (isLinked) {
			set({ providerToUnlink: provider, showUnlinkModal: true });
		} else {
			const rawUrl =
				import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
			const backendUrl = rawUrl.replace(/\/api\/v1\/?$/, "");
			window.location.href = `${backendUrl}/auth/${provider}/redirect`;
		}
	},

	confirmUnlink: async () => {
		const { providerToUnlink, userId, unlinkPassword } = get();
		if (!providerToUnlink || !userId) return;
		try {
			const response = await api.delete(
				`/users/${userId}/social/${providerToUnlink}`,
				{
					data: unlinkPassword ? { password: unlinkPassword } : undefined,
				},
			);

			const updatedUser = response.data.user;
			if (updatedUser) {
				useAuthStore
					.getState()
					.setAuth(
						updatedUser.id,
						updatedUser.username,
						updatedUser.look,
						updatedUser.isGuest,
						updatedUser.role,
						updatedUser.socialAccounts,
						updatedUser.joinedAt,
						updatedUser.achievements,
					);
			}

			// Limpiar estados del modal y contraseña
			set({
				showUnlinkModal: false,
				showForcePasswordModal: false,
				unlinkPassword: "",
				unlinkPasswordError: "",
			});

			get().refreshProfile();
			useToastStore
				.getState()
				.showToast(t("profile:profileStoreActions.cuentaDeDesvinculada", { providerToUnlink }), "success");
		} catch (err: any) {
			if (err.response?.status === 403 || err.response?.status === 428) {
				set({ showForcePasswordModal: true });
			} else {
				useToastStore
					.getState()
					.showToast(
						err.response?.data?.message || t("profile:profileStoreActions.errorAlDesvincular"),
						"danger",
					);
			}
		}
	},

	closeForcePasswordModal: () => {
		set({
			showForcePasswordModal: false,
			unlinkPassword: "",
			unlinkPasswordError: "",
		});
	},

	// ---- amistad ----
	loadFriendRequests: async () => {
		set({ friendsLoading: true });
		try {
			const [receivedRes, sentRes] = await Promise.all([
				api.get("/friends/pending", { hideLoader: true } as any),
				api.get("/friends/sent", { hideLoader: true } as any),
			]);
			set({
				pendingReceived: receivedRes.data.data ?? [],
				pendingSent: sentRes.data.data ?? [],
				friendsLoading: false,
				friendsFailed: false,
			});
		} catch (error) {
			console.error("Error loading friend requests:", error);
			set({ friendsLoading: false, friendsFailed: true });
		}
	},

	sendFriendRequest: async () => {
		const { userId, notMyProfile } = get();
		if (!notMyProfile || !userId) return;
		set({ isSendingRequest: true });
		try {
			await api.post(`/friends/${userId}/request`);
			get().loadFriendRequests();
			useToastStore
				.getState()
				.showToast(t("profile:profileStoreActions.solicitudDeAmistadEnviada"), "success");
		} catch (err: any) {
			useToastStore
				.getState()
				.showToast(
					err.response?.data?.message || t("profile:profileStoreActions.errorAlEnviarSolicitud"),
					"danger",
				);
		} finally {
			set({ isSendingRequest: false });
		}
	},

	acceptRequest: async (otherUserId) => {
		if (answering.has(otherUserId)) return;
		answering.add(otherUserId);
		try {
			const res = await api.post(`/friends/${otherUserId}/accept`);
			announceAchievements(res.data?.newAchievements);
			get().loadFriendRequests();
			get().refreshProfile();
			useToastStore.getState().showToast(t("profile:profileStoreActions.solicitudAceptada"), "success");
		} catch (err: any) {
			useToastStore
				.getState()
				.showToast(err.response?.data?.message || t("profile:profileStoreActions.errorAlAceptar"), "danger");
		} finally {
			answering.delete(otherUserId);
		}
	},

	rejectRequest: async (otherUserId) => {
		if (answering.has(otherUserId)) return;
		answering.add(otherUserId);
		try {
			await api.post(`/friends/${otherUserId}/reject`);
			get().loadFriendRequests();
			useToastStore.getState().showToast(t("profile:profileStoreActions.solicitudRechazada"), "info");
		} catch (err: any) {
			useToastStore
				.getState()
				.showToast(
					err.response?.data?.message || t("profile:profileStoreActions.errorAlRechazar"),
					"danger",
				);
		} finally {
			answering.delete(otherUserId);
		}
	},

	cancelRequest: async (otherUserId) => {
		if (answering.has(otherUserId)) return;
		answering.add(otherUserId);
		try {
			await api.post(`/friends/${otherUserId}/cancel`);
			get().loadFriendRequests();
			useToastStore.getState().showToast(t("profile:profileStoreActions.solicitudCancelada"), "info");
		} catch (err: any) {
			useToastStore
				.getState()
				.showToast(
					err.response?.data?.message || t("profile:profileStoreActions.errorAlCancelar"),
					"danger",
				);
		} finally {
			answering.delete(otherUserId);
		}
	},

	removeFriend: async (friendId) => {
		if (answering.has(friendId)) return;
		answering.add(friendId);
		try {
			await api.delete(`/friends/${friendId}`);
			get().refreshProfile();
			set({ showRemoveFriendModal: false });
			useToastStore.getState().showToast(t("profile:profileStoreActions.amigoEliminado"), "info");
		} catch (err: any) {
			useToastStore
				.getState()
				.showToast(
					err.response?.data?.message || t("profile:profileStoreActions.errorAlEliminarAmigo"),
					"danger",
				);
		} finally {
			answering.delete(friendId);
		}
	},
});

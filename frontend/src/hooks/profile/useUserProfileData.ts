// src/hooks/profile/useUserProfileData.ts

import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios.ts";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import type { GameRecord } from "../../types/api.ts";
import type { FriendRequest, UserRecord } from "../../types/user.ts";

export function useUserProfileData(userId: string | undefined, refreshKey = 0) {
	const { id: myId, isGuest } = useAuthStore();
	const navigate = useNavigate();

	const [games, setGames] = useState<GameRecord[]>([]);
	const [profileUser, setProfileUser] = useState<UserRecord | null>(null);
	const [loading, setLoading] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);
	const [pendingReceived, setPendingReceived] = useState<FriendRequest[]>([]);
	const [pendingSent, setPendingSent] = useState<FriendRequest[]>([]);
	const [friendsLoading, setFriendsLoading] = useState(false);
	const [friendsFailed, setFriendsFailed] = useState(false);
	const loadedUserId = useRef<string | null>(null);

	const fetchData = useCallback(async () => {
		if (!userId || (!myId && !isGuest)) {
			setLoading(false);
			return;
		}

		// Solo se muestra la pantalla de carga al abrir otro perfil; al refrescar
		// el mismo (quitar un amigo, aceptar una solicitud…) se mantiene la vista
		if (loadedUserId.current !== userId) setLoading(true);
		setLoadFailed(false);
		try {
			const gamesEndpoint =
				String(myId) === userId ? "/me/games" : `/users/${userId}/games`;

			const [userRes, gamesRes] = await Promise.all([
				api.get(`/users/${userId}`, { hideLoader: true } as any),
				api.get(gamesEndpoint, { hideLoader: true } as any),
			]);

			const newProfileUser = userRes.data.data ?? userRes.data;

			const newGames = gamesRes.data.data ?? gamesRes.data;
			setProfileUser(newProfileUser ?? null);
			setGames(newGames);
			loadedUserId.current = userId;

			// Si es mi perfil, también actualizar AuthStore con los datos más recientes
			if (String(myId) === userId && newProfileUser) {
				const { setAuth } = useAuthStore.getState();

				setAuth(
					newProfileUser.id,
					newProfileUser.username,
					newProfileUser.look,
					newProfileUser.isGuest,
					newProfileUser.role,
					newProfileUser.socialAccounts,
					newProfileUser.joinedAt,
					newProfileUser.achievements,
				);

				await loadFriendRequests();
			} else if (!isGuest) {
				// Para saber si ya hay una solicitud entre los dos
				void loadFriendRequests();
			}
		} catch (error: any) {
			// Si es 404, redirigir a la página de usuario no encontrado
			if (error?.response?.status === 404) {
				navigate("/user-not-found", { replace: true });
				return;
			}
			console.error("Error fetching user profile:", error);
			// Si ya se estaba viendo este perfil, se queda como estaba
			setLoadFailed(loadedUserId.current !== userId);
		} finally {
			setLoading(false);
		}
	}, [userId, myId, isGuest, navigate]);

	const loadFriendRequests = async () => {
		setFriendsLoading(true);
		try {
			const [receivedRes, sentRes] = await Promise.all([
				api.get("/friends/pending", { hideLoader: true } as any),
				api.get("/friends/sent", { hideLoader: true } as any),
			]);
			setPendingReceived(receivedRes.data.data ?? []);
			setPendingSent(sentRes.data.data ?? []);
			setFriendsFailed(false);
		} catch (error) {
			console.error("Error loading friend requests:", error);
			setFriendsFailed(true);
		} finally {
			setFriendsLoading(false);
		}
	};

	useEffect(() => {
		fetchData();
	}, [fetchData, refreshKey]);

	// Método para refrescar manualmente desde fuera
	const refreshUserData = useCallback(() => {
		fetchData();
	}, [fetchData]);

	return {
		games,
		profileUser,
		loading,
		loadFailed,
		refreshUserData,
		pendingReceived,
		pendingSent,
		friendsLoading,
		friendsFailed,
		loadFriendRequests,
	};
}

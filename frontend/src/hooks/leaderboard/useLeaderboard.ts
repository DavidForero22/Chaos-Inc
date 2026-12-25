import { useCallback, useEffect, useState } from "react";
import { useLeaderboardStore } from "../../store/leaderboard/useLeaderboardStore";
import api from "../../api/axios";

export function useLeaderboard() {
	const { users, setUsers } = useLeaderboardStore();
	const [isLoading, setIsLoading] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);

	const fetchLeaderboard = useCallback(async () => {
		setIsLoading(true);
		setLoadFailed(false);
		try {
			const response = await api.get(`/leaderboard`, { hideLoader: true } as any);
			setUsers(response.data);
		} catch (err) {
			console.error("Error cargando la clasificación:", err);
			setLoadFailed(true);
		} finally {
			setIsLoading(false);
		}
	}, [setUsers]);

	useEffect(() => {
		fetchLeaderboard();
	}, [fetchLeaderboard]);

	// Si ya hay una clasificación de antes, se ve esa mientras llega la nueva o si falla
	const isEmpty = users.length === 0;
	return {
		users,
		isLoading: isLoading && isEmpty,
		loadFailed: loadFailed && isEmpty,
		retry: fetchLeaderboard,
	};
}

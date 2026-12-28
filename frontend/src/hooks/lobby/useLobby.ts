// src/hooks/useLobby.ts
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import type { RoomData } from "../../types/api";
import { useLoadingStore } from "../../store/ui/useLoadingStore";
import { useRoomStore } from "../../store/room/useRoomStore";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useLobbySocket } from "./useLobbySockets";
import { t } from "../../i18n";

/** Los bots ceden su sitio: solo está completa si todos son personas */
export const isRoomFull = (room: RoomData) =>
	(room.players ?? []).filter((player) => !player.is_bot).length >= room.max_players;

export const isRoomJoinable = (room: RoomData) =>
	room.status === "waiting" && !isRoomFull(room);

const rank = (room: RoomData, activeRoomId: string | null) => {
	if (room.room_id === activeRoomId) return 0;
	if (isRoomJoinable(room)) return 1;
	return room.status === "waiting" ? 2 : 3;
};

export function useLobby() {
	const [rooms, setRooms] = useState<RoomData[]>([]);
	const [searchQuery, setSearchQuery] = useState("");
	const [isLoadingRooms, setIsLoadingRooms] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);

	const navigate = useNavigate();
	const { startLoading, stopLoading } = useLoadingStore();

	// Estado global de sala activa
	const activeRoomId = useRoomStore((state) => state.roomId);
	const setRoomId = useRoomStore((state) => state.setRoomId);
	const [isValidatingRoom, setIsValidatingRoom] = useState(
		!!useRoomStore.getState().roomId,
	);

	// --- Validar si la sala activa sigue existiendo ---
	const checkActiveRoom = useCallback(async () => {
		const state = useRoomStore.getState();
		const currentRoomId = state.roomId;
		const isJoining = state.isJoining;

		if (!currentRoomId || isJoining) {
			setIsValidatingRoom(false);
			return;
		}

		try {
			const response = await api.get(
				`/rooms/${encodeURIComponent(currentRoomId)}`,
				{
					hideLoader: true,
				} as any,
			);
			const roomData = response.data;

			if (roomData.status === "finished") {
				setRoomId(null);
			}
		} catch (error: any) {
			if (error.response?.status === 404) {
				setRoomId(null);
			}
		} finally {
			setIsValidatingRoom(false);
		}
	}, [setRoomId]);

	// Carga inicial de salas
	const fetchRooms = useCallback(
		async (showLocalLoader = false) => {
			if (showLocalLoader) setIsLoadingRooms(true);
			try {
				const response = await api.get("/rooms", { hideLoader: true } as any);
				const newRooms: RoomData[] = response.data;
				setRooms(newRooms);
				setLoadFailed(false);

				// Sincronizar roomId si el jugador aparece en otra sala (ej: otra pestaña)
				const myId = useAuthStore.getState().id;
				if (myId) {
					const myRoom = newRooms.find((room) =>
						room.players?.some((player) => String(player.id) === String(myId)),
					);
					const currentRoomId = useRoomStore.getState().roomId;
					if (myRoom && myRoom.room_id !== currentRoomId) {
						setRoomId(myRoom.room_id);
					}
				}
			} catch (error) {
				console.error("Error al cargar las salas:", error);
				setLoadFailed(true);
			} finally {
				if (showLocalLoader) setIsLoadingRooms(false);
			}
		},
		[setRoomId],
	);

	// Validar sala activa al montar
	useEffect(() => {
		checkActiveRoom();
	}, [checkActiveRoom]);

	// Cargar salas al montar (solo la primera vez)
	useEffect(() => {
		fetchRooms(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Escuchar actualizaciones del lobby vía WebSocket
	const handleRoomListUpdated = useCallback(() => {
		fetchRooms(false);
		checkActiveRoom();
	}, [fetchRooms, checkActiveRoom]);

	useLobbySocket({ onRoomListUpdated: handleRoomListUpdated });

	// Unirse a una sala
	const handleJoinRoom = async (roomId: string, password: string = "") => {
		startLoading(t("rooms:useLobby.entrandoALaSala"));
		try {
			const response = await api.post(`/rooms/${roomId}/join`, {
				password,
			});
			navigate(`/rooms/${roomId}`, {
				state: { playerName: response.data.player },
			});
		} catch (error: any) {
			console.log(error.response);
			throw error;
		} finally {
			stopLoading();
		}
	};

	// Buscar por nombre o por código (el código, completo y sin importar espacios ni guiones)
	const query = searchQuery.trim().toLowerCase();
	const code = query.replace(/[\s-]/g, "");
	const filteredRooms = rooms
		.filter(
			(room) =>
				!query ||
				room.name.toLowerCase().includes(query) ||
				room.room_id.toLowerCase() === code,
		)
		// Primero la tuya, luego donde se puede entrar y al final las partidas en curso.
		// Dentro de cada grupo se respeta el orden del servidor para que no bailen al actualizarse.
		.sort((a, b) => rank(a, activeRoomId) - rank(b, activeRoomId));

	return {
		rooms,
		filteredRooms,
		searchQuery,
		setSearchQuery,
		handleJoinRoom,
		isLoadingRooms,
		loadFailed,
		fetchRooms,
		activeRoomId,
		isValidatingRoom,
	};
}

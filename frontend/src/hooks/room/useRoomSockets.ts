// src/hooks/room/useRoomSockets.ts
import { useToastStore } from "../../store/ui/useToastStore";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import echo from "../../echo";
import { useRoomStore } from "../../store/room/useRoomStore.ts";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import api from "../../api/axios.ts";

/**
 * Este hook vive en un componente global y sigue activo durante la partida. Allí los datos
 * de la sala de espera no se usan (la mesa llega por /sync), así que no hay que pedirlos.
 */
const refreshRoom = () => {
	if (window.location.pathname.startsWith("/game/")) return;
	useRoomStore.getState().fetchRoomData();
};

interface UseRoomSocketsProps {
	roomId: string | undefined;
}

export function useRoomSockets({ roomId }: UseRoomSocketsProps) {
	const navigate = useNavigate();
	const { isJoining, needsPassword, hasToken } = useRoomStore();

	useEffect(() => {
		if (isJoining || needsPassword || !hasToken || !roomId) return;

		const channel = echo.join(`room.${roomId}`);

		channel
			.leaving((user: any) => {
				refreshRoom();
				
				if (user && user.id) {
					api
						.post(`/rooms/${roomId}/report-disconnect`, {
							disconnected_player_id: user.id,
							disconnected_player_name:
								user.username || user.name || "Invitado",
						})
						.catch(() => {});
				}
			})
			.listen(".RoomStateUpdated", (event: any) => {
				const myPlayerId = useAuthStore.getState().id;

				// La administración ha cerrado la sala
				if (event.room_closed) {
					useToastStore.getState().showToast("La administración ha cerrado esta sala.", "warn");
					navigate("/rooms", { replace: true });
					return;
				}

				// Comprobar si el evento trae un expulsado y si eres tu
				if (
					event.kicked_player_id &&
					String(event.kicked_player_id) === String(myPlayerId)
				) {
					useRoomStore.getState().setWasKicked(true);
				} else {
					refreshRoom();
				}
			})
			.listen(".GameStarted", () => {
				navigate(`/game/${roomId}`);
			});

		return () => {
			echo.leave(`room.${roomId}`);
		};
	}, [roomId, isJoining, needsPassword, hasToken, navigate]);
}

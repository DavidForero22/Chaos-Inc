// src/components/character/saveLook.ts
// Guarda tu personaje en el servidor y lo cambia en todos los sitios donde ya se ve.

import api from "../../api/axios";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useRoomStore } from "../../store/room/useRoomStore";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore";
import type { CharacterLook } from "./pieces";

export async function saveLook(look: CharacterLook) {
	const myId = useAuthStore.getState().id;
	const res = await api.put(`/users/${myId}/look`, { look }, { hideLoader: true } as any);
	// Con la sesión caducada la petición no falla, pero vuelve vacía
	if (!res.data?.look) throw new Error("Sin respuesta");

	useAuthStore.getState().setLook(res.data.look);
	announceAchievements(res.data.newAchievements);
	// Tu fila de la sala de espera, sin aguardar al aviso del servidor
	useRoomStore.setState(({ room }) => ({
		room: room && {
			...room,
			players: room.players?.map((p) => (String(p.id) === String(myId) ? { ...p, look: res.data.look } : p)),
		},
	}));
}

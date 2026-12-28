// src/hooks/room/useRoomInvites.ts
// Las invitaciones de la sala que nadie ha contestado. Se piden otra vez con cada cambio de la sala.

import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../api/axios";
import type { RoomData } from "../../types/api";
import type { PendingInvite } from "../../types/inbox";

export function useRoomInvites(room: RoomData) {
	const [pending, setPending] = useState<PendingInvite[]>([]);
	const latest = useRef(0);
	const url = `/rooms/${encodeURIComponent(room.room_id)}/invites`;

	const refresh = useCallback(async () => {
		const mine = ++latest.current;
		try {
			const { data } = await api.get(url, { hideLoader: true, quietRateLimit: true } as any);
			if (data && mine === latest.current) setPending(data.data);
		} catch {
			// Solo adornan las sillas: con el siguiente cambio de la sala se vuelven a pedir
		}
	}, [url]);

	// `room` es un objeto nuevo cada vez que el servidor avisa de un cambio
	useEffect(() => void refresh(), [room, refresh]);

	const invite = async (friendId: string) => {
		await api.post(`${url}/${friendId}`, {}, { hideLoader: true, quietRateLimit: true } as any);
		await refresh();
	};

	const withdraw = async (friendId: string) => {
		await api.delete(`${url}/${friendId}`, { hideLoader: true, quietRateLimit: true } as any);
		await refresh();
	};

	return { pending, invite, withdraw };
}

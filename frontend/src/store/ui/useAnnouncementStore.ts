// src/store/ui/useAnnouncementStore.ts
// Aviso global de la administración y estado del mantenimiento.

import { create } from "zustand";
import api from "../../api/axios";
import type { PublicAnnouncement } from "../../types/admin";

const DISMISSED_KEY = "dismissedAnnouncement";

interface AnnouncementState {
	data: PublicAnnouncement | null;
	dismissedId: number | null;
	refresh: () => Promise<void>;
	dismiss: (id: number) => void;
	/** Marca el mantenimiento como activo al recibir un 503 (sin esperar al siguiente sondeo) */
	setMaintenance: (message: string | null) => void;
}

export const useAnnouncementStore = create<AnnouncementState>((set) => ({
	data: null,
	dismissedId: Number(sessionStorage.getItem(DISMISSED_KEY)) || null,
	refresh: async () => {
		try {
			const res = await api.get("/announcements/current", { hideLoader: true } as any);
			if (res?.data) set({ data: res.data as PublicAnnouncement });
		} catch {
			/* Si falla, se queda el último aviso conocido */
		}
	},
	dismiss: (id) => {
		sessionStorage.setItem(DISMISSED_KEY, String(id));
		set({ dismissedId: id });
	},
	setMaintenance: (message) =>
		set((st) => ({
			data: {
				announcement: st.data?.announcement ?? null,
				maintenance: { enabled: true, message },
			},
		})),
}));

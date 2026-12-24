import { create } from "zustand";
import { afterIntro } from "../../intro/afterIntro";
import { playAchievementSound } from "../../utils/achievementSound";

export interface AchievementNotification {
	id: number;
	achievementId: string;
}

interface AchievementNotificationState {
	/** Cola de avisos: solo se ve el primero */
	notifications: AchievementNotification[];
	/** Puesto en la tanda del que se ve, desde 0 */
	step: number;
	addAchievementNotification: (achievementId: string) => void;
	/** Quita el que se ve y enseña el siguiente */
	nextAchievementNotification: () => void;
}

let lastId = 0;

export const useAchievementNotificationStore =
	create<AchievementNotificationState>((set, get) => ({
		notifications: [],
		step: 0,
		addAchievementNotification: (achievementId) => {
			const isFirst = get().notifications.length === 0;
			set((state) => ({
				notifications: [...state.notifications, { id: ++lastId, achievementId }],
			}));
			if (isFirst) void playAchievementSound(0);
		},
		nextAchievementNotification: () => {
			const notifications = get().notifications.slice(1);
			const step = notifications.length ? get().step + 1 : 0;
			set({ notifications, step });
			if (notifications.length) void playAchievementSound(step);
		},
	}));

/** Avisa de los logros conseguidos fuera de la partida, cuando la animación de inicio ya no los tapa */
export function announceAchievements(ids?: string[]) {
	if (!ids?.length) return;
	void afterIntro().then(() => ids.forEach((id) => useAchievementNotificationStore.getState().addAchievementNotification(id)));
}

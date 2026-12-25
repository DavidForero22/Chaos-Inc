// src/store/useNotificationStore.ts

import { create } from "zustand";
import { useGameStore } from "../game/useGameStore";
import { t } from "../../i18n";

export type NotificationType =
	| "attack"
	| "heal"
	| "perk"
	| "achievement"
	| "luck"
	| "default";

export interface GameNotification {
	id: string;
	type: NotificationType;
	message: string;
	iconKey: string;
}

// Interfaz para los registros persistentes
export interface LogEntry {
	id: string;
	timestamp: string;
	/** Ronda y turno en los que pasó, para agrupar el registro */
	turn: () => string;
	/** Se escriben al mostrarlos, para que cambien con el idioma */
	message: () => string;
	/** Habla de quien está jugando aquí */
	mine: boolean;
}

/** Ronda y jugador del turno en curso */
function currentTurnLabel(): () => string {
	const data = useGameStore.getState().gameData;
	if (!data?.game) return () => "";
	const { game, me } = data;
	const isMine = String(game.current_turn) === String(me.id);
	const player = game.opponents.find(
		(o) => String(o.id) === String(game.current_turn),
	);
	const round_number = game.round_number;
	return () => {
		if (isMine) return t("common:useNotificationStore.rondaTuTurno", { round_number });
		if (player) return t("common:useNotificationStore.rondaTurnoDe", { round_number, name: player.name });
		return t("common:useNotificationStore.ronda", { round_number });
	};
}

interface NotificationState {
	// --- Notificaciones Efímeras (Burbujas derecha) ---
	notifications: GameNotification[];
	addNotification: (notif: Omit<GameNotification, "id">) => void;
	removeNotification: (id: string) => void;

	// --- Registros Persistentes (GameLog / Slack) ---
	logs: LogEntry[];
	addLog: (message: () => string, mine: boolean) => void;
	clearLogs: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
	// 1. ESTADO DE NOTIFICACIONES EFÍMERAS
	notifications: [],

	addNotification: (notif) => {
		const id = Math.random().toString(36).substring(2, 9);

		set((state) => {
			const current =
				state.notifications.length >= 5
					? state.notifications.slice(1)
					: state.notifications;

			return { notifications: [...current, { ...notif, id }] };
		});

		setTimeout(() => {
			set((state) => ({
				notifications: state.notifications.filter((n) => n.id !== id),
			}));
		}, 4000);
	},

	removeNotification: (id) =>
		set((state) => ({
			notifications: state.notifications.filter((n) => n.id !== id),
		})),

	// 2. ESTADO DE REGISTROS (LOGS)
	logs: [],

	addLog: (message, mine) =>
		set((state) => {
			const now = new Date();
			const timestamp = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
			const newEntry: LogEntry = {
				id:
					typeof crypto !== "undefined" && crypto.randomUUID
						? crypto.randomUUID()
						: Math.random().toString(36).substring(2, 15),
				timestamp,
				turn: currentTurnLabel(),
				message,
				mine,
			};
			return { logs: [...state.logs, newEntry] };
		}),

	clearLogs: () => set({ logs: [] }),
}));

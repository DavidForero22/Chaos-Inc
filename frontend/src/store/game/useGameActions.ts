// src/store/game/useGameActions.ts

import { create } from "zustand";
import { logWithTime } from "../../utils/logger";
import { useGameStore } from "./useGameStore";
import { postAction } from "./liveSync";
import { useRoomStore } from "../room/useRoomStore";
import { useToastStore } from "../ui/useToastStore";
import { t } from "../../i18n";

/** Motivo que da el servidor: las reglas del juego lo envían en `error` y las validaciones en `message` */
const errorText = (error: any, fallback: string): string =>
	error.response?.data?.error || error.response?.data?.message || fallback;

const showError = (error: any, fallback: string) =>
	useToastStore.getState().showToast(errorText(error, fallback), "danger");

interface GameActionsState {
	// --- Estado ---
	isActionLocked: boolean;

	// --- Acciones ---
	setIsActionLocked: (locked: boolean) => void;
	playTurn: (
		cardId: string,
		targetId: string,
		perkKey?: string,
		sacrificeCardId?: string,
	) => Promise<boolean>;
	reactToAttack: (
		reaction: "dodge" | "accept",
		cardId?: string,
	) => Promise<boolean>;
	reactToMultiAttack: (
		reaction: "dodge" | "accept",
		cardId?: string,
	) => Promise<boolean>;
	endTurn: () => Promise<void>;
	discardCards: (cardIds: string[]) => Promise<void>;
	discardPerks: (perkIds: string[]) => Promise<void>;
	resolveSabotage: (cardId: string) => Promise<void>;
	/** Contra bots: que empiecen, que vayan a cámara rápida o que acaben la partida */
	setBotPace: (pace: "begin" | "fast" | "end") => Promise<void>;
}

export const useGameActions = create<GameActionsState>((set, get) => ({
	isActionLocked: false,

	setIsActionLocked: (locked) => set({ isActionLocked: locked }),

	playTurn: async (cardId, targetId, perkKey, sacrificeCardId) => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return false;

		set({ isActionLocked: true });
		try {
			const res = await postAction(
				`/rooms/${encodeURIComponent(roomId)}/action`,
				{
					card_id: cardId,
					target_id: targetId,
					...(perkKey && { perk_key: perkKey }),
					...(sacrificeCardId && { sacrifice_card_id: sacrificeCardId }),
				},
				{ hideLoader: true } as any,
			);
			applyGameData(res.data);
			set({ isActionLocked: false });
			return true;
		} catch (error: any) {
			set({ isActionLocked: false });
			logWithTime(
				"useGameActions.ts::playTurn() - Error al jugar el turno. ",
				error.response,
				"error",
			);
			showError(error, t("game:useGameActions.noHemosPodidoJugarLaCarta"));
			return false;
		}
	},

	reactToAttack: async (reaction, cardId) => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return false;

		set({ isActionLocked: true });
		try {
			const res = await postAction(`/rooms/${encodeURIComponent(roomId)}/react`, {
				reaction,
				card_id: cardId,
			});
			applyGameData(res.data);
			set({ isActionLocked: false });
			return true;
		} catch (error: any) {
			set({ isActionLocked: false });
			logWithTime(
				"useGameActions.ts::reactToAttack() - Error al reaccionar al ataque. ",
				error.response,
				"error",
			);
			showError(error, t("game:useGameActions.noHemosPodidoResponderAlAtaque"));
			return false;
		}
	},

	reactToMultiAttack: async (reaction, cardId) => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return false;

		set({ isActionLocked: true });
		try {
			const res = await postAction(
				`/rooms/${encodeURIComponent(roomId)}/react-multi`,
				{
					reaction,
					card_id: cardId,
				},
			);
			applyGameData(res.data);
			set({ isActionLocked: false });
			return true;
		} catch (error: any) {
			set({ isActionLocked: false });
			if (error.response?.status === 422) return false;
			logWithTime(
				"useGameActions.ts::reactToMultiAttack() - Error al reaccionar al ataque masivo. ",
				error.response,
			);
			showError(error, t("game:useGameActions.noHemosPodidoResponderAlAtaque"));
			return false;
		}
	},

	endTurn: async () => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return;

		set({ isActionLocked: true });
		try {
			const res = await postAction(
				`/rooms/${encodeURIComponent(roomId)}/end-turn`,
				{},
			);
			applyGameData(res.data);
			set({ isActionLocked: false });
		} catch (error) {
			set({ isActionLocked: false });
			showError(error, t("game:useGameActions.noHemosPodidoTerminarElTurno"));
		}
	},

	discardCards: async (cardIds: string[]) => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return;

		set({ isActionLocked: true });
		try {
			const res = await postAction(
				`/rooms/${encodeURIComponent(roomId)}/discard`,
				{
					card_ids: cardIds,
				},
			);
			applyGameData(res.data);
			set({ isActionLocked: false });
		} catch (error: any) {
			set({ isActionLocked: false });
			showError(error, t("game:useGameActions.noHemosPodidoDescartarLasCartas"));
		}
	},

	discardPerks: async (perkIds: string[]) => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return;

		set({ isActionLocked: true });
		try {
			const res = await postAction(
				`/rooms/${encodeURIComponent(roomId)}/discard-perks`,
				{
					perk_ids: perkIds,
				},
			);
			applyGameData(res.data);
			set({ isActionLocked: false });
		} catch (error: any) {
			set({ isActionLocked: false });
			showError(error, t("game:useGameActions.noHemosPodidoDescartarEl"));
		}
	},

	resolveSabotage: async (cardId: string) => {
		const roomId = useRoomStore.getState().roomId;
		const { applyGameData } = useGameStore.getState();
		const isActionLocked = get().isActionLocked;

		if (!roomId || isActionLocked) return;

		set({ isActionLocked: true });
		try {
			const res = await postAction(
				`/rooms/${encodeURIComponent(roomId)}/react-discard`,
				{
					card_id: cardId,
				},
			);
			applyGameData(res.data);
			set({ isActionLocked: false });
		} catch (error) {
			set({ isActionLocked: false });
			showError(error, t("game:useGameActions.noHemosPodidoDescartarLaCarta"));
		}
	},

	setBotPace: async (pace) => {
		const roomId = useRoomStore.getState().roomId;
		if (!roomId) return;

		try {
			const res = await postAction(`/rooms/${encodeURIComponent(roomId)}/pace`, { pace }, { hideLoader: pace !== "end" } as any);
			useGameStore.getState().applyGameData(res.data);
		} catch (error) {
			// Si no llega el aviso de empezar, los bots empiezan solos al cabo de un rato
			if (pace !== "begin") showError(error, t("game:useGameActions.noHemosPodidoAcelerarLaPartida"));
		}
	},
}));

// src/hooks/game/utils/useDebug.ts
// Cambios de prueba en la partida: se ven al momento, se envían en orden y se pueden deshacer.

import { useCallback, useRef, useState } from "react";
import api from "../../../api/axios";
import type { CardCatalogItem } from "../../../types/api";
import type { BasePlayer, GameData } from "../../../types/live-game";
import { postAction, requestSync } from "../../../store/game/liveSync";
import { useGameStore } from "../../../store/game/useGameStore";
import { useToastStore } from "../../../store/ui/useToastStore";

export interface DebugChange {
	player_id: string;
	set_stress?: number;
	set_is_dead?: boolean;
	/** Del catálogo: cada una se añade a la mano */
	add_cards?: number[];
	/** Cartas concretas de la mano */
	remove_cards?: string[];
}

export type Outcome = "boss" | "intern" | "union" | "cancelled";

interface Step {
	text: string;
	changes: DebugChange[];
	/** Cómo estaba cada jugador antes */
	before: DebugChange[];
	/** Identificadores de las cartas creadas por cada cambio; llegan con la respuesta */
	added: string[][];
}

interface Job {
	changes: DebugChange[];
	step?: Step;
}

/** Tú primero y después los rivales, de los que el servidor no manda la energía máxima */
export const allPlayers = (data: GameData): BasePlayer[] =>
	[data.me, ...data.game.opponents].map((p) => ({ ...p, max_stress: p.max_stress ?? (p.role === "boss" ? 5 : 4) }));

/** Clave de «cartas dadas a este jugador en esta sesión de pruebas» */
export const givenKey = (playerId: string, cardId: number) => `${playerId}:${cardId}`;

const reason = (error: any, fallback: string): string =>
	error.response?.status === 429
		? "Demasiados cambios seguidos: espera un momento."
		: error.response?.data?.message || fallback;

/** Aplica los cambios en pantalla sin esperar al servidor */
function preview(changes: DebugChange[]) {
	const data = useGameStore.getState().gameData;
	if (!data) return;
	const patch = <T extends BasePlayer>(player: T): T =>
		changes
			.filter((c) => c.player_id === player.id)
			.reduce((p, c) => ({ ...p, stress: c.set_stress ?? p.stress, is_dead: c.set_is_dead ?? p.is_dead }), player);
	useGameStore.setState({
		gameData: { ...data, me: patch(data.me), game: { ...data.game, opponents: data.game.opponents.map(patch) } },
	});
}

export function useDebug(roomId: string) {
	const showToast = useToastStore((state) => state.showToast);
	const [history, setHistory] = useState<Step[]>([]);
	const [notice, setNotice] = useState("");
	const [given, setGiven] = useState<Record<string, number>>({});
	const [isBusy, setIsBusy] = useState(false);
	const [catalog, setCatalog] = useState<CardCatalogItem[] | null>(null);
	const [catalogFailed, setCatalogFailed] = useState(false);

	const queue = useRef<Job[]>([]);
	const sending = useRef(false);

	const url = `/rooms/${encodeURIComponent(roomId)}/debug`;

	const loadCatalog = useCallback(async () => {
		setCatalogFailed(false);
		try {
			const res = await api.get("/cards", { hideLoader: true } as any);
			setCatalog(res.data.data);
		} catch {
			setCatalogFailed(true);
		}
	}, []);

	const count = (changes: DebugChange[], sign: 1 | -1) =>
		setGiven((prev) => {
			const next = { ...prev };
			for (const c of changes)
				for (const id of c.add_cards ?? []) {
					const key = givenKey(c.player_id, id);
					next[key] = Math.max(0, (next[key] ?? 0) + sign);
				}
			return next;
		});

	/** Lo que se pulse mientras hay un envío en curso sale junto en el siguiente */
	const flush = async () => {
		if (sending.current) return;
		sending.current = true;
		setIsBusy(true);

		while (queue.current.length) {
			const jobs = queue.current.splice(0);
			try {
				const res = await postAction(url, { changes: jobs.flatMap((job) => job.changes) }, { hideLoader: true } as any);
				let i = 0;
				for (const job of jobs) {
					const added = job.changes.map(() => res.data.results[i++].added_cards as string[]);
					if (job.step) job.step.added = added;
				}
				// Si queda algo por enviar, esta mesa ya es antigua: vale la de la última respuesta
				if (!queue.current.length) useGameStore.getState().applyGameData(res.data.game_state);
				if (res.data.game_state?.game?.game_over) setHistory([]);
			} catch (error: any) {
				const lost = [...jobs, ...queue.current.splice(0)];
				for (const job of lost) if (job.step) count(job.changes, -1);
				setHistory((prev) => prev.filter((step) => !lost.some((job) => job.step === step)));
				setNotice("");
				showToast(reason(error, "No se ha podido aplicar el cambio."), "danger");
				requestSync();
			}
		}

		sending.current = false;
		setIsBusy(false);
	};

	const send = (job: Job) => {
		queue.current.push(job);
		preview(job.changes);
		void flush();
	};

	const apply = (text: string, changes: DebugChange[]) => {
		const data = useGameStore.getState().gameData;
		if (!data || !changes.length) return;
		const before = allPlayers(data)
			.filter((p) => changes.some((c) => c.player_id === p.id && (c.set_stress !== undefined || c.set_is_dead !== undefined)))
			.map((p) => ({ player_id: p.id, set_stress: p.stress, set_is_dead: p.is_dead }));
		const step: Step = { text, changes, before, added: [] };
		setHistory((prev) => [...prev, step]);
		setNotice(text);
		count(changes, 1);
		send({ changes, step });
	};

	/** Se espera a que no quede nada en camino: hacen falta los identificadores de las cartas */
	const undo = () => {
		const step = history[history.length - 1];
		if (!step || isBusy) return;
		const removed = step.changes
			.map((c, i) => ({ player_id: c.player_id, remove_cards: step.added[i] ?? [] }))
			.filter((c) => c.remove_cards.length);
		setHistory((prev) => prev.slice(0, -1));
		setNotice(`Deshecho: ${step.text}`);
		count(step.changes, -1);
		send({ changes: [...step.before, ...removed] });
	};

	/** Termina la partida para toda la sala. El resultado llega por el socket, como en cualquier final */
	const finish = async (outcome: Outcome) => {
		setIsBusy(true);
		try {
			await api.post(url, { room_actions: { force_win: outcome } }, { hideLoader: true } as any);
			setHistory([]);
			setNotice("");
			return true;
		} catch (error: any) {
			showToast(reason(error, "No se ha podido terminar la partida."), "danger");
			return false;
		} finally {
			setIsBusy(false);
		}
	};

	return { catalog, catalogFailed, loadCatalog, given, notice, isBusy, canUndo: history.length > 0 && !isBusy, apply, undo, finish };
}

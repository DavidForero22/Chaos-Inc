// src/store/game/liveSync.ts
// Decide cuándo pedir la mesa al servidor durante la partida:
// - agrupa los avisos que llegan casi a la vez en una sola petición,
// - no la pide si el aviso lo ha provocado una jugada propia (su respuesta ya trae la mesa),
// - y la reintenta si el servidor responde que hay demasiadas peticiones (429).

import type { AxiosRequestConfig } from "axios";
import api from "../../api/axios";
import { useGameStore } from "./useGameStore";

const DEBOUNCE_MS = 100;
const RETRY_MS = 3000;
const MAX_RETRY_MS = 60000;
/** El aviso del socket puede llegar algo después de la respuesta: recordar la jugada un rato */
const REMEMBER_MS = 5000;

interface OwnAction {
	status: "pending" | "ok" | "failed";
	/** Ha llegado un aviso suyo mientras estaba en curso */
	notified: boolean;
	/** Ha llegado un aviso de otra persona mientras estaba en curso */
	overlapped: boolean;
}

const ownActions = new Map<string, OwnAction>();
let timer: ReturnType<typeof setTimeout> | null = null;

/** Pide la mesa dentro de un momento; si ya había una petición esperando, la sustituye */
export function requestSync(delay = DEBOUNCE_MS, retryMs = RETRY_MS) {
	if (timer) clearTimeout(timer);

	timer = setTimeout(() => {
		timer = null;
		useGameStore
			.getState()
			.syncGame()
			.catch((error: any) => {
				// Si entretanto ya se ha pedido otra, esa se encarga
				if (error?.response?.status !== 429 || timer) return;

				const retryAfter = Number(error.response.headers?.["retry-after"]);
				const wait = retryAfter > 0 ? retryAfter * 1000 : retryMs;
				requestSync(Math.min(wait, MAX_RETRY_MS), Math.min(retryMs * 2, MAX_RETRY_MS));
			});
	}, delay);
}

/** Al salir de la partida: que no quede ninguna petición esperando */
export function cancelSync() {
	if (timer) clearTimeout(timer);
	timer = null;
	ownActions.clear();
}

/** Aviso de cambio recibido por el socket */
export function onStateChanged(actionId?: string | null) {
	const own = actionId ? ownActions.get(actionId) : undefined;

	if (own && own.status !== "failed") {
		own.notified = true;
		return;
	}

	// Cambio ajeno: la respuesta de una jugada en curso podría traer la mesa anterior a él
	ownActions.forEach((action) => {
		if (action.status === "pending") action.overlapped = true;
	});
	requestSync();
}

function newActionId() {
	// randomUUID solo existe en páginas seguras (https o localhost)
	return typeof crypto.randomUUID === "function"
		? crypto.randomUUID()
		: `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Envía una jugada marcada con un identificador, que vuelve en el aviso del socket. Sin la pantalla de
 * «Cargando…», que taparía el principio de la animación; de las dobles pulsaciones se ocupa isActionLocked.
 */
export async function postAction(url: string, body: unknown, config: AxiosRequestConfig & { hideLoader?: boolean } = {}) {
	const id = newActionId();
	const action: OwnAction = { status: "pending", notified: false, overlapped: false };
	ownActions.set(id, action);

	try {
		const res = await api.post(url, body, {
			hideLoader: true,
			...config,
			headers: { ...config.headers, "X-Action-Id": id },
		} as AxiosRequestConfig);
		action.status = res?.data ? "ok" : "failed";
		return res;
	} catch (error) {
		action.status = "failed";
		throw error;
	} finally {
		// Se ejecuta después de que la jugada aplique su respuesta
		if (action.overlapped || (action.status === "failed" && action.notified)) requestSync();
		setTimeout(() => ownActions.delete(id), REMEMBER_MS);
	}
}

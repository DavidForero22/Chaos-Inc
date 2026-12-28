// src/components/game/animations/director.ts
// Pone en fila las animaciones de la mesa y las reproduce una a una. No decide nada de la partida: si se
// corta o no se puede ver, la mesa ya tiene los datos buenos y solo deja de retenerlos.

import { useGameStore } from "../../../store/game/useGameStore";
import { holdOf, useStageStore, type Hold } from "../../../store/game/useStageStore";
import type { AttackScene, AttackTarget } from "../../../types/live-game";
import { PERKS_DICTIONARY, VISION_PERK } from "../../../data/game/perks";
import { createActor, type Actor } from "./actor";
import { attackScene, drinkScene, equipScene, quitScene, stealScene, type Scene, type SceneTools } from "./scenes";

export type Request =
	| { kind: "attack"; source: string; weapon: "stapler" | "potato" | "folder"; targets: AttackTarget[] }
	| { kind: "drink"; source: string; drinkers: string[]; gear: "cup" | "mug" }
	| { kind: "equip"; id: string; perk: string }
	| { kind: "steal"; source: string; target: string }
	| { kind: "quit"; ids: string[] };

/** Si se acumulan más, sobran las viejas: la mesa no puede ir por detrás de la partida */
const MAX_WAITING = 2;
/** Lo que tarda tu personaje en asomar, y en irse */
const ENTER_MS = 240;
/** Una pasiva recién jugada tarda un poco en llegar del servidor */
const SLOT_WAIT_MS = 1500;
/** Sin fotogramas en este tiempo, la ventana está tapada: se corta para no retener las fichas */
const STALL_MS = 1001;

/** Qué pasiva pone una carta, si es que pone alguna */
const perkOf = (cardId: number) =>
	cardId === VISION_PERK.cardType ? "vision_bonus" : Object.keys(PERKS_DICTIONARY).find((perk) => PERKS_DICTIONARY[perk].cardType === cardId);

let layer: HTMLElement | null = null;
let waiting: { key: number; request: Request }[] = [];
let running: { key: number; request: Request } | null = null;
let keys = 0;
/** Cambia al cortar todo: lo que estuviera en marcha se da por terminado */
let take = 0;

export const canAnimate = () => !document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Donde se dibuja lo que vuela. Sin ella no hay animaciones */
export function setStageLayer(element: HTMLElement | null) {
	layer = element;
	if (!element) clearStage();
}

const everyone = () => {
	const data = useGameStore.getState().gameData;
	return data ? [data.me, ...data.game.opponents] : [];
};
const playerOf = (id: string) => everyone().find((player) => String(player.id) === id);
const isMe = (id: string) => String(useGameStore.getState().gameData?.me.id) === id;

const castOf = (request: Request): string[] => {
	switch (request.kind) {
		case "attack":
			return [request.source, ...request.targets.map((target) => target.id)];
		case "drink":
			return request.drinkers;
		case "steal":
			return [request.source, request.target];
		case "quit":
			return request.ids;
		case "equip":
			return [request.id];
	}
};

/** A quién le cambia algo, y por tanto hay que retener hasta que se vea */
const affectedBy = (request: Request): string[] =>
	request.kind === "attack" ? request.targets.map((target) => target.id) : request.kind === "drink" ? request.drinkers : [];

const release = (key: number, id?: string) =>
	useStageStore.setState((state) => ({ holds: state.holds.filter((hold) => hold.scene !== key || (id !== undefined && hold.id !== id)) }));

function hold(key: number, ids: string[], first = false) {
	const { holds } = useStageStore.getState();
	const added = ids.flatMap((id): Hold[] => {
		const player = playerOf(id);
		const shown = holdOf(holds, id) ?? player;
		return shown ? [{ scene: key, id, stress: shown.stress, is_dead: shown.is_dead }] : [];
	});
	useStageStore.setState({ holds: first ? [...added, ...holds] : [...holds, ...added] });
}

/** Pone una animación en la fila */
export function play(request: Request) {
	if (!layer || !canAnimate() || !castOf(request).length || !castOf(request).every(playerOf)) return;

	// En una Inspección cada uno responde a su ritmo: si aún no ha empezado, se juntan
	const last = waiting.at(-1);
	if (request.kind === "attack" && last?.request.kind === "attack" && request.weapon === "folder" && last.request.weapon === "folder" && last.request.source === request.source) {
		const known = new Set(last.request.targets.map((target) => target.id));
		const added = request.targets.filter((target) => !known.has(target.id));
		last.request = { ...last.request, targets: [...last.request.targets, ...added] };
		hold(last.key, added.map((target) => target.id));
		return;
	}

	const item = { key: ++keys, request };
	// El golpe va antes que la dimisión que provoca, aunque llegue después
	const before = request.kind === "attack" ? waiting.findIndex((other) => other.request.kind === "quit" && other.request.ids.some((id) => request.targets.some((target) => target.id === id))) : -1;
	if (before >= 0) waiting.splice(before, 0, item);
	else waiting.push(item);
	hold(item.key, affectedBy(request), before >= 0);

	// Una dimisión no se salta: es la única vez que se ve
	while (waiting.filter((other) => other.request.kind !== "quit").length > MAX_WAITING) {
		const old = waiting.findIndex((other) => other.request.kind !== "quit");
		release(waiting[old].key);
		waiting.splice(old, 1);
	}
	useStageStore.setState({ isBusy: true });
	if (!running) void next();
}

/** Quien acaba de quedar fuera de la partida sigue en su sitio hasta que lo deja */
export function playQuit(ids: string[]) {
	if (!layer || !canAnimate() || !ids.length) return;
	const key = ++keys;
	waiting.push({ key, request: { kind: "quit", ids } });
	const holds = ids.map((id): Hold => ({ scene: key, id, stress: playerOf(id)?.stress ?? 0, is_dead: false, mood: "enfadado" }));
	useStageStore.setState((state) => ({ holds: [...state.holds, ...holds], isBusy: true }));
	if (!running) void next();
}

/** Corta lo que haya y deja la mesa como está de verdad */
export function clearStage() {
	take++;
	waiting = [];
	useStageStore.setState({ holds: [], landing: null, isMyBodyOut: false, isBusy: false });
}

async function next() {
	const item = waiting.shift();
	running = item ?? null;
	if (!item) {
		useStageStore.setState({ isBusy: false, isMyBodyOut: false });
		return;
	}
	const mine = take;
	try {
		await perform(item.key, item.request, mine);
	} catch (error) {
		console.error("No se ha podido animar la jugada", error);
	} finally {
		if (mine === take) release(item.key);
	}
	await next();
}

const frame = () =>
	new Promise<number>((resolve) => {
		const stalled = window.setTimeout(() => {
			clearStage();
			resolve(performance.now());
		}, STALL_MS);
		requestAnimationFrame((now) => {
			window.clearTimeout(stalled);
			resolve(now);
		});
	});

/** Reproduce `draw` de 0 a `length`. Devuelve false si se ha cortado */
async function run(length: number, mine: number, draw: (t: number) => void, cues: Scene["cues"] = []) {
	const pending = [...cues].sort((a, b) => a[0] - b[0]);
	let last = await frame();
	for (let t = 0; ; ) {
		if (mine !== take) return false;
		while (pending.length && pending[0][0] <= t) pending.shift()![1]();
		draw(Math.min(t, length));
		if (t >= length) return true;
		const now = await frame();
		// Si la pestaña se atasca, la animación espera en vez de dar un salto
		t += Math.min(50, now - last) * useStageStore.getState().speed;
		last = now;
	}
}

function findActor(id: string): Actor | null {
	const mine = isMe(id);
	const seat = [...document.querySelectorAll<HTMLElement>("[data-lab-player]")].find((element) => element.dataset.labPlayer === id);
	const body = mine ? layer?.parentElement?.querySelector<HTMLElement>("[data-body='me']") : seat?.querySelector<HTMLElement>("[data-body]");
	if (!seat || !body) return null;
	const box = seat.getBoundingClientRect();
	return createActor({ id, isMe: mine, look: playerOf(id)?.look ?? null, body, cover: box, plate: box });
}

async function waitForSlot(id: string, perk: string, mine: number) {
	const until = performance.now() + SLOT_WAIT_MS;
	while (mine === take && performance.now() < until) {
		const seat = [...document.querySelectorAll<HTMLElement>("[data-lab-player]")].find((element) => element.dataset.labPlayer === id);
		const slot = seat?.querySelector<HTMLElement>(`[data-perk="${perk}"]`) ?? seat?.querySelector<HTMLElement>("[data-perk-count]");
		if (slot?.getBoundingClientRect().width) return slot;
		await frame();
	}
	return null;
}

async function perform(key: number, request: Request, mine: number) {
	const stage = layer;
	if (!stage) return;
	const cast = [...new Set(castOf(request))];
	// Al ponerte una pasiva bota tu retrato: no hace falta que salga tu personaje
	const meActs = request.kind !== "equip" && cast.some(isMe);
	if (meActs) useStageStore.setState({ isMyBodyOut: true });

	const actors = new Map<string, Actor>();
	let scene: Scene | null = null;
	try {
		let slot: HTMLElement | null = null;
		if (request.kind === "equip") {
			useStageStore.setState({ landing: { id: request.id, perk: request.perk } });
			slot = await waitForSlot(request.id, request.perk, mine);
			if (!slot) return;
		}
		// React pinta tu personaje, o el gesto enfadado, antes de medir nada
		await frame();
		await frame();
		if (mine !== take) return;

		for (const id of cast) {
			if (request.kind === "equip" && isMe(id)) continue;
			const actor = findActor(id);
			if (actor) actors.set(id, actor);
		}
		const me = [...actors.values()].find((actor) => actor.isMe);

		const tools: SceneTools = {
			stage,
			actor: (id) => actors.get(id) ?? null,
			reveal: (id) => release(key, id),
		};
		// Se mide con tu personaje en su sitio, y luego se esconde para que asome
		scene = sceneFor(request, tools, slot);
		me?.sink(1);
		if (!scene) return;

		if (me && !(await run(ENTER_MS, mine, (t) => me.sink((1 - t / ENTER_MS) ** 2)))) return;
		if (!(await run(scene.length, mine, scene.draw, scene.cues))) return;
		if (me) await run(ENTER_MS, mine, (t) => me.sink((t / ENTER_MS) ** 2));
	} finally {
		scene?.dispose?.();
		actors.forEach((actor) => actor.reset());
		stage.replaceChildren();
		if (mine === take) useStageStore.setState({ landing: null, isMyBodyOut: false });
	}
}

function sceneFor(request: Request, tools: SceneTools, slot: HTMLElement | null): Scene | null {
	switch (request.kind) {
		case "attack":
			return attackScene(tools, request.source, request.weapon, request.targets);
		case "drink":
			return drinkScene(tools, request.drinkers, request.gear);
		case "steal":
			return stealScene(tools, request.source, request.target);
		case "quit":
			return quitScene(tools, request.ids);
		case "equip":
			return slot && equipScene(tools, request.id, slot, (PERKS_DICTIONARY[request.perk] ?? VISION_PERK).image);
	}
}

/* ───────────── De lo que cuenta el servidor a lo que se ve ───────────── */

/** Un ataque ya resuelto */
export const playAttack = ({ card_id, source, potato, targets }: AttackScene) =>
	play({ kind: "attack", source: String(source), weapon: card_id === 7 ? "folder" : potato ? "potato" : "stapler", targets: targets.map((target) => ({ ...target, id: String(target.id) })) });

/** Una carta que se ve en la mesa sin que nadie la tenga que responder */
export function playCard(cardId: number, source: string | number, target?: string | number | null) {
	const from = String(source);
	const perk = perkOf(cardId);
	if (cardId === 2) play({ kind: "drink", source: from, drinkers: [from], gear: "cup" });
	else if (cardId === 8) play({ kind: "drink", source: from, drinkers: everyone().filter((player) => !player.is_dead).map((player) => String(player.id)), gear: "mug" });
	else if (cardId === 4 && target != null && String(target) !== from) play({ kind: "steal", source: from, target: String(target) });
	else if (perk) play({ kind: "equip", id: from, perk });
}

/** Quien pasa a estar fuera entre dos estados de la partida */
export function watchQuits() {
	return useGameStore.subscribe((now, before) => {
		if (now.gameOver || now.gameData?.game.game_over) return clearStage();
		if (!now.gameData || !before.gameData || now.gameData === before.gameData) return;
		const wasDead = new Map([before.gameData.me, ...before.gameData.game.opponents].map((player) => [String(player.id), player.is_dead]));
		playQuit(everyone().filter((player) => player.is_dead && wasDead.get(String(player.id)) === false).map((player) => String(player.id)));
	});
}

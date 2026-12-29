// src/components/game/animations/director.ts
// Pone en fila las animaciones de la mesa y las reproduce una a una. No decide nada de la partida: si se
// corta o no se puede ver, la mesa ya tiene los datos buenos y solo deja de retenerlos.

import { useGameStore } from "../../../store/game/useGameStore";
import { holdOf, useStageStore, type Hold } from "../../../store/game/useStageStore";
import type { AttackScene, AttackTarget, FinalBlow } from "../../../types/live-game";
import { PERKS_DICTIONARY, VISION_PERK } from "../../../data/game/perks";
import type { Mood } from "../../character/pieces";
import { createActor, type Actor } from "./actor";
import { IN, OUT, STILL } from "./timeline";
import { finalBlowScene } from "./finalBlow";
import { deathScene } from "./moments";
import { attackScene, drinkScene, equipScene, stealScene, type Scene, type SceneTools, type Weapon } from "./scenes";

export type Request =
	| { kind: "attack"; source: string; weapon: Weapon; targets: AttackTarget[] }
	| { kind: "drink"; drinkers: string[]; gear: "cup" | "mug" }
	| { kind: "equip"; id: string; perk: string }
	| { kind: "steal"; source: string; target: string }
	| { kind: "quit"; ids: string[] };

/** Si se acumulan más, sobran las viejas: la mesa no puede ir por detrás de la partida */
const MAX_WAITING = 2;
/** Lo que tarda tu personaje en asomar, y en irse */
const ENTER_MS = 190;
/** Una pasiva recién jugada tarda un poco en llegar del servidor */
const SLOT_WAIT_MS = 1500;
/** Al responder tú, la mesa llega antes que el aviso del golpe: la muerte lo espera para ir detrás */
const BLOW_WAIT_MS = 600;
/** Sin fotogramas en este tiempo, la ventana está tapada: se corta para no retener las fichas */
const STALL_MS = 1001;

/** Qué pasiva pone una carta, si es que pone alguna */
const perkOf = (cardId: number) =>
	cardId === VISION_PERK.cardType ? "vision_bonus" : Object.keys(PERKS_DICTIONARY).find((perk) => PERKS_DICTIONARY[perk].cardType === cardId);

let layer: HTMLElement | null = null;
interface Waiting {
	key: number;
	request: Request;
	/** Antes de este momento no empieza */
	from?: number;
}
let waiting: Waiting[] = [];
let running: Waiting | null = null;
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

const isDying = (id: string) => waiting.some(({ request }) => request.kind === "quit" && request.ids.includes(id));

/** Pone una animación en la fila */
export function play(request: Request) {
	// Un golpe que llega tarde no mueve a quien ya ha explotado
	if (request.kind === "attack") {
		const targets = request.targets.filter(({ id }) => !playerOf(id)?.is_dead || isDying(id));
		if (!targets.length) return;
		request = { ...request, targets };
	}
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
	// El golpe va antes que la muerte que provoca, aunque llegue después
	const before = request.kind === "attack" ? waiting.findIndex((other) => other.request.kind === "quit" && other.request.ids.some((id) => request.targets.some((target) => target.id === id))) : -1;
	if (before >= 0) waiting.splice(before, 0, item);
	else waiting.push(item);
	hold(item.key, affectedBy(request), before >= 0);

	// Una muerte no se salta: es la única vez que se ve
	while (waiting.filter((other) => other.request.kind !== "quit").length > MAX_WAITING) {
		const old = waiting.findIndex((other) => other.request.kind !== "quit");
		release(waiting[old].key);
		waiting.splice(old, 1);
	}
	useStageStore.setState({ isBusy: true });
	if (!running) void next();
}

/** Quien acaba de quedar fuera de la partida sigue entero hasta que explota */
export function playQuit(ids: string[]) {
	if (!layer || !canAnimate() || !ids.length) return;
	const key = ++keys;
	waiting.push({ key, request: { kind: "quit", ids }, from: performance.now() + BLOW_WAIT_MS });
	const holds = ids.map((id): Hold => ({ scene: key, id, stress: playerOf(id)?.stress ?? 0, is_dead: false, mood: "enfadado" }));
	useStageStore.setState((state) => ({ holds: [...state.holds, ...holds], isBusy: true }));
	if (!running) void next();
}

/** Corta lo que haya y deja la mesa como está de verdad */
export function clearStage() {
	take++;
	waiting = [];
	useStageStore.setState({ holds: [], faces: {}, landing: null, isMyBodyOut: false, isBusy: false });
}

async function next() {
	while (waiting[0]?.from && performance.now() < waiting[0].from) {
		running = waiting[0];
		await frame();
	}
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

export function findActor(id: string, mood?: Mood): Actor | null {
	const mine = isMe(id);
	const seat = [...document.querySelectorAll<HTMLElement>("[data-lab-player]")].find((element) => element.dataset.labPlayer === id);
	const body = mine ? layer?.parentElement?.querySelector<HTMLElement>("[data-body='me']") : seat?.querySelector<HTMLElement>("[data-body]");
	if (!seat || !body) return null;
	return createActor({ id, isMe: mine, look: playerOf(id)?.look ?? null, mood, body, plate: seat.querySelector<HTMLElement>("[data-plate]") ?? seat });
}

/** Tu personaje asoma con un pequeño bote y se vuelve a esconder detrás de tu ficha */
const enter = (me: Actor, t: number) => me.seat.set({ ...STILL, y: t < 0.75 ? me.depth - (me.depth + 10) * OUT(t / 0.75) : -10 * (1 - (t - 0.75) * 4) }, 0);
const leave = (me: Actor, t: number) => me.seat.set({ ...STILL, y: me.depth * IN(t) }, 0);

/** Una cara para el personaje y para su retrato; sin ella, la que le toca por cómo va la partida */
export const setFace = (id: string, mood: Mood) => useStageStore.setState((state) => ({ faces: { ...state.faces, [id]: mood } }));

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
			const actor = findActor(id, request.kind === "quit" ? "furioso" : undefined);
			if (actor) actors.set(id, actor);
		}
		const me = [...actors.values()].find((actor) => actor.isMe);

		const tools: SceneTools = {
			stage,
			actor: (id) => actors.get(id) ?? null,
			reveal(id) {
				const seen = () => holdOf(useStageStore.getState().holds, id) ?? playerOf(id);
				const before = seen();
				release(key, id);
				return (before?.stress ?? 0) - (seen()?.stress ?? 0);
			},
			face: setFace,
		};
		// Se mide con tu personaje en su sitio, y luego se esconde para que asome
		scene = sceneFor(request, tools, slot);
		scene?.draw(0);
		if (me) enter(me, 0);
		if (!scene) return;

		if (me && !(await run(ENTER_MS, mine, (t) => enter(me, t / ENTER_MS)))) return;
		if (!(await run(scene.length, mine, scene.draw, scene.cues))) return;
		if (me) {
			useStageStore.setState({ faces: {} });
			await run(ENTER_MS, mine, (t) => leave(me, t / ENTER_MS));
		}
	} finally {
		scene?.dispose?.();
		actors.forEach((actor) => actor.reset());
		stage.replaceChildren();
		if (mine === take) useStageStore.setState({ faces: {}, landing: null, isMyBodyOut: false });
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
			return deathScene(tools, request.ids);
		case "equip":
			return slot && equipScene(tools, request.id, slot, (PERKS_DICTIONARY[request.perk] ?? VISION_PERK).image);
	}
}

/** El último golpe, con la mesa quieta: quien lo recibe sigue en su sitio hasta que sale volando */
export async function playFinalBlow(blow: FinalBlow, page: HTMLElement) {
	const stage = layer, office = document.getElementById("contenido");
	clearStage();
	page.replaceChildren();
	if (!stage || !office) return;
	const mine = take, key = ++keys, source = String(blow.source), target = String(blow.target);
	const cast = everyone().filter((player) => !player.is_dead || String(player.id) === target || String(player.id) === source).map((player) => String(player.id));
	const isIn = [source, target].some(isMe), hit = playerOf(target);
	useStageStore.setState({ holds: hit ? [{ scene: key, id: target, stress: hit.stress, is_dead: false }] : [], faces: { [target]: "susto" }, isMyBodyOut: isIn, isBusy: true });

	const actors = new Map<string, Actor>();
	// Al mover la mesa, lo que va fijo dentro de ella se coloca respecto a ella
	const root = stage.parentElement!;
	let scene: Scene | null = null;
	try {
		await frame();
		await frame();
		if (mine !== take) return;
		for (const id of cast) {
			if (isMe(id) && !isIn) continue;
			const actor = findActor(id);
			if (actor) actors.set(id, actor);
		}
		root.style.left = `${-office.getBoundingClientRect().left}px`;
		root.style.right = "auto";
		root.style.width = "100vw";
		// Al acercarse, la mesa se sale de la ventana
		office.style.transformOrigin = "0 0";
		document.documentElement.style.overflow = "hidden";
		scene = finalBlowScene(
			{ stage, actor: (id) => actors.get(id) ?? null, reveal: (id) => (release(key, id), 0), face: setFace },
			{ page, office, source, target, targetLook: hit?.look ?? null, weapon: weaponOf(blow), others: cast.filter((id) => id !== source && id !== target) },
		);
		await run(scene.length, mine, scene.draw, scene.cues);
	} catch (error) {
		console.error("No se ha podido animar el golpe final", error);
	} finally {
		scene?.dispose?.();
		root.style.left = root.style.right = root.style.width = office.style.transformOrigin = document.documentElement.style.overflow = "";
		actors.forEach((actor) => actor.reset());
		stage.replaceChildren();
		page.replaceChildren();
		if (mine === take) clearStage();
	}
}

/* ───────────── De lo que cuenta el servidor a lo que se ve ───────────── */

const weaponOf = ({ card_id, potato }: Pick<FinalBlow, "card_id" | "potato">): Weapon => (card_id === 7 ? "folder" : potato ? "potato" : "stapler");

/** Un ataque ya resuelto */
export const playAttack = ({ card_id, source, potato, targets }: AttackScene) =>
	play({ kind: "attack", source: String(source), weapon: weaponOf({ card_id, potato }), targets: targets.map((target) => ({ ...target, id: String(target.id) })) });

/** Una carta que se ve en la mesa sin que nadie la tenga que responder */
export function playCard(cardId: number, source: string | number, target?: string | number | null) {
	const from = String(source);
	const perk = perkOf(cardId);
	if (cardId === 2) play({ kind: "drink", drinkers: [from], gear: "cup" });
	else if (cardId === 8) play({ kind: "drink", drinkers: everyone().filter((player) => !player.is_dead).map((player) => String(player.id)), gear: "mug" });
	else if (cardId === 4 && target != null && String(target) !== from) play({ kind: "steal", source: from, target: String(target) });
	else if (perk) play({ kind: "equip", id: from, perk });
}

/** Quien pasa a estar fuera entre dos estados de la partida */
export function watchQuits() {
	return useGameStore.subscribe((now, before) => {
		const isOver = (state: typeof now) => !!state.gameOver || !!state.gameData?.game.game_over;
		if (isOver(now)) {
			// Solo una vez: lo que venga después no corta el golpe final
			if (!isOver(before)) clearStage();
			return;
		}
		if (!now.gameData || !before.gameData || now.gameData === before.gameData) return;
		const wasDead = new Map([before.gameData.me, ...before.gameData.game.opponents].map((player) => [String(player.id), player.is_dead]));
		playQuit(everyone().filter((player) => player.is_dead && wasDead.get(String(player.id)) === false).map((player) => String(player.id)));
	});
}

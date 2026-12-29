// src/components/game/lab/simulation.ts
// Partida simulada para el banco de pruebas: tú contra cuatro bots, sin servidor.
// Rellena los mismos almacenes que la partida real (useGameStore, useGameActions,
// useNotificationStore), así que la mesa se pinta con sus componentes de verdad.

import { create } from "zustand";
import { CARD_NAMES } from "../../../data/game/cards";
import { useGameStore } from "../../../store/game/useGameStore";
import { useGameActions } from "../../../store/game/useGameActions";
import { useGameUIStore } from "../../../store/game/useGameUIStore";
import { useNotificationStore } from "../../../store/ui/useNotificationStore";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { playAttack, playCard as showCard, play } from "../animations/director";
import { randomLook, type CharacterLook } from "../../character/pieces";
import type { CardInstance, FinalBlow, GameData, Opponent, PlayerPerks, PlayerRole } from "../../../types/live-game";

/* ───────────── Estado del banco de pruebas (efectos, pósits, interruptores) ───────────── */

export type Tone = "bad" | "good" | "neutral";

export interface LabHit {
	to: string;
	text: string;
	tone: Tone;
}

export interface LabEffect {
	id: number;
	from: string;
	cardName: string;
	image?: string;
	hits: LabHit[];
}

interface LabState {
	fixes: boolean;
	notesOn: boolean;
	stageOn: boolean;
	effectsOn: boolean;
	fast: boolean;
	effects: LabEffect[];
	notes: Record<string, string>;
	ended: { title: string; text: string } | null;
	/** Viñetas del golpe final que se están viendo */
	blow: FinalBlow | null;
	set: (patch: Partial<Pick<LabState, "fixes" | "notesOn" | "stageOn" | "effectsOn" | "fast" | "blow">>) => void;
	pushEffect: (e: Omit<LabEffect, "id">) => void;
	dropEffect: (id: number) => void;
	setNote: (playerId: string, note: string | null) => void;
}

/** Personaje de cada bot: al azar, el mismo mientras no se recargue */
const botLooks: Record<string, CharacterLook> = {};

let effectSeq = 0;

export const useLabStore = create<LabState>((set) => ({
	fixes: true,
	notesOn: true,
	stageOn: true,
	effectsOn: false,
	fast: false,
	effects: [],
	notes: {},
	ended: null,
	blow: null,
	set: (patch) => set(patch),
	pushEffect: (e) => set((s) => ({ effects: [...s.effects, { ...e, id: ++effectSeq }] })),
	dropEffect: (id) => set((s) => ({ effects: s.effects.filter((x) => x.id !== id) })),
	setNote: (playerId, note) =>
		set((s) => {
			const notes = { ...s.notes };
			if (note) notes[playerId] = note;
			else delete notes[playerId];
			return { notes };
		}),
}));

/* ───────────── Cartas ───────────── */

type CardDef = Omit<CardInstance, "id">;

const CARDS: Record<number, CardDef> = {
	1: { card_id: 1, type: "attack", target: "opponent", get base_name() { return CARD_NAMES[1]; }, get name() { return CARD_NAMES[1]; }, description: "Inflige 1 punto de estrés a un oponente vivo dentro de tu rango de visión.", lore: "Al contable le cayó una grapadora en la cabeza.", image: "attack.png", icons: ["opponent", "attack"], category: "normal" },
	2: { card_id: 2, type: "heal", target: "self", get base_name() { return CARD_NAMES[2]; }, get name() { return CARD_NAMES[2]; }, description: "Reduce tu propio estrés en 1 punto.", lore: "Tomas una taza de té entre todo el caos de la oficina.", image: "heal.png", icons: ["self", "heal"], category: "normal" },
	3: { card_id: 3, type: "default", target: "self", get base_name() { return CARD_NAMES[3]; }, get name() { return CARD_NAMES[3]; }, description: "Evita un ataque contra ti.", lore: "Si lo piensas bien, los impuestos son un ataque contra tu persona.", image: "dodge.png", icons: ["self", "dodge"], category: "normal" },
	4: { card_id: 4, type: "default", target: "opponent", get base_name() { return CARD_NAMES[4]; }, get name() { return CARD_NAMES[4]; }, description: "Roba una carta aleatoria de la mano de un oponente.", lore: "Pensaba que el nombre del tupper era el nombre del plato...", image: "steal.png", icons: ["opponent", "steal"], category: "normal" },
	6: { card_id: 6, type: "default", target: "opponent", get base_name() { return CARD_NAMES[6]; }, get name() { return CARD_NAMES[6]; }, description: "Bloquea el siguiente turno de un rival. Tiene un 25% de probabilidad de evadir el bloqueo.", lore: "¡Código marrón, código marrón!", image: "block.png", icons: ["opponent", "block"], category: "normal" },
	7: { card_id: 7, type: "attack", target: "opponents", get base_name() { return CARD_NAMES[7]; }, get name() { return CARD_NAMES[7]; }, description: "Ataca a todos los oponentes vivos a la vez.", lore: "Una presencia terrorífica ha entrado en la sala...", image: "multi_attack.png", icons: ["opponents", "attack"], category: "normal" },
	8: { card_id: 8, type: "heal", target: "all", get base_name() { return CARD_NAMES[8]; }, get name() { return CARD_NAMES[8]; }, description: "Cura a todos los jugadores vivos 1 punto de estrés, tú incluido.", lore: "Sin tele y sin cerveza, todos pierden la cabeza.", image: "multi_heal.png", icons: ["all", "heal"], category: "normal" },
};

/** Frecuencia de cada carta en el mazo simulado */
const DECK_WEIGHTS: [number, number][] = [
	[1, 10],
	[2, 4],
	[3, 5],
	[4, 3],
	[6, 2],
	[7, 2],
	[8, 2],
];

let cardSeq = 0;
const makeCard = (cardId: number): CardInstance => ({ ...CARDS[cardId], id: `lab-${++cardSeq}` });

const drawCardId = () => {
	const total = DECK_WEIGHTS.reduce((n, [, w]) => n + w, 0);
	let r = Math.random() * total;
	for (const [id, w] of DECK_WEIGHTS) {
		r -= w;
		if (r <= 0) return id;
	}
	return 1;
};

/* ───────────── Jugadores ───────────── */

interface SimPlayer {
	id: string;
	name: string;
	role: Exclude<PlayerRole, "hidden">;
	stress: number;
	max: number;
	dead: boolean;
	blocked: boolean;
	killer: string | null;
	hand: CardInstance[];
	perks?: PlayerPerks;
	bot: boolean;
}

const NO_PERKS: PlayerPerks = {
	has_shield: false,
	vision_range: 1,
	vision_bonus: 0,
	has_distance: false,
	has_storage: false,
	has_luck: false,
	has_potato_launcher: false,
};

const MAX_HAND = 5;
const TURN_SECONDS = 60;
const ROLE_NAME: Record<string, string> = { boss: "Jefe", secretary: "Secretario", union: "Sindicato", intern: "Becaria" };

let players: SimPlayer[] = [];
let myId = "";
let turn = 0;
let round = 1;
let deckCount = 60;
let limits = { single: false, multi: false };
let deadline = 0;
let pausedRemaining: number | null = null;
let pending: { from: SimPlayer; resolve: () => void } | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];
let running = false;

const me = () => players.find((p) => p.id === myId)!;
const byId = (id: string) => players.find((p) => String(p.id) === String(id));
const alive = () => players.filter((p) => !p.dead);
const current = () => players[turn];

const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		const factor = useLabStore.getState().fast ? 0.45 : 1;
		timers.push(setTimeout(resolve, ms * factor));
	});

/** Distancia por asientos entre vivos, en círculo */
const distance = (a: SimPlayer, b: SimPlayer) => {
	const seats = alive().includes(a) && alive().includes(b) ? alive() : players;
	const i = seats.indexOf(a);
	const j = seats.indexOf(b);
	const d = Math.abs(i - j);
	return Math.min(d, seats.length - d);
};

/* ───────────── Pintar: convertir la simulación en GameData ───────────── */

const publish = () => {
	if (!running) return;
	const m = me();
	const now = Date.now();
	const remaining = pausedRemaining ?? Math.max(0, Math.round((deadline - now) / 1000));
	const opponents: Opponent[] = players
		.filter((p) => p.id !== myId)
		.map((p) => {
			const dist = distance(m, p);
			return {
				id: p.id,
				name: p.name,
				// Solo el Jefe se ve; los demás se descubren al caer
				role: p.role === "boss" || p.dead ? p.role : "hidden",
				look: (botLooks[p.id] ??= randomLook("neutral")),
				stress: p.stress,
				max_stress: p.max,
				is_dead: p.dead,
				killer_name: p.killer,
				is_online: true,
				conditions: { acting_boss: false, is_blocked: p.blocked },
				perks: p.perks ?? NO_PERKS,
				cards_count: p.hand.length,
				distance: dist,
				is_in_range: dist <= 1,
			};
		});

	const data: GameData = {
		me: {
			id: m.id,
			name: m.name,
			role: m.role,
			look: useAuthStore.getState().look,
			stress: m.stress,
			max_stress: m.max,
			is_dead: m.dead,
			killer_name: m.killer,
			is_online: true,
			conditions: { acting_boss: false, is_blocked: m.blocked, skip_next_turn: false, must_discard: false },
			perks: m.perks ?? NO_PERKS,
			cards: [...m.hand],
			max_hand_size: MAX_HAND,
			turn_limits: { single_attack_used: limits.single, multi_attack_used: limits.multi },
			combat_state: {
				is_defending_single: pending !== null,
				is_defending_multi: false,
				is_attacking_single: false,
				is_attacking_multi: false,
			},
			luck_challenge: null,
			range: 1,
		},
		game: {
			current_turn: useLabStore.getState().ended ? "" : current().id,
			opponents,
			is_solo: false,
			game_over: false,
			winner_role: null,
			round_number: round,
			deck_count: deckCount,
			boss_disconnected: false,
			acting_boss_disconnected: false,
			ending_soon: false,
			has_acting_boss: false,
			effectively_over: false,
			pending_single_attack_target: pending ? myId : null,
			pending_multi_attack_targets: [],
			player_in_luck_challenge: null,
			player_pending_sabotage: null,
			turn_timeout: TURN_SECONDS,
			turn_expires_at: pausedRemaining !== null ? 0 : Math.round(deadline / 1000),
			turn_remaining: remaining,
		},
	};
	useGameStore.getState().applyGameData(data);
};

/* ───────────── Registro, avisos y efectos ───────────── */

const log = (message: string) => useNotificationStore.getState().addLog(() => message, message.includes(me().name));
const notify = (message: string, iconKey: string, type: "attack" | "heal" | "default" = "default") =>
	useNotificationStore.getState().addNotification({ message, iconKey, type });
const effect = (from: SimPlayer, card: CardInstance, hits: LabHit[]) => {
	if (useLabStore.getState().stageOn) {
		if (card.card_id === 1 || card.card_id === 7) {
			playAttack({ card_id: card.card_id, source: from.id, potato: false, targets: hits.map((h) => ({ id: h.to, result: h.text === "Esquivado" ? "dodged" : "hit" })) });
		} else showCard(card.card_id, from.id, hits[0]?.to);
	}
	useLabStore.getState().pushEffect({ from: from.id, cardName: card.name, image: card.image, hits });
};

const takeCard = (p: SimPlayer, cardId: number) => {
	const i = p.hand.findIndex((c) => c.card_id === cardId);
	return i === -1 ? null : p.hand.splice(i, 1)[0];
};

const draw = (p: SimPlayer, n: number) => {
	for (let i = 0; i < n; i++) p.hand.push(makeCard(drawCardId()));
	deckCount = Math.max(0, deckCount - n);
};

/** Aplica estrés. Devuelve el texto del sello. */
const hurt = (target: SimPlayer, by: SimPlayer, amount = 1): LabHit => {
	target.stress = Math.min(target.max, target.stress + amount);
	if (target.stress >= target.max) {
		target.dead = true;
		target.killer = by.name;
		log(`${target.name} ha sido despedido. Era ${ROLE_NAME[target.role]}.`);
		// Si cae el Jefe, el Secretario cae con él
		if (target.role === "boss") {
			players
				.filter((p) => p.role === "secretary" && !p.dead)
				.forEach((s) => {
					s.dead = true;
					s.killer = by.name;
					log(`${s.name} sale por la puerta con su jefe. Era Secretario.`);
				});
		}
		return { to: target.id, text: "Despedido", tone: "bad" };
	}
	return { to: target.id, text: "+1 estrés", tone: "bad" };
};

const heal = (target: SimPlayer): LabHit | null => {
	if (target.dead) return null;
	const before = target.stress;
	target.stress = Math.max(0, target.stress - 1);
	return { to: target.id, text: before === target.stress ? "Sin estrés" : "−1 estrés", tone: "good" };
};

/** Comprueba si alguien ha ganado */
const checkEnd = () => {
	const live = alive();
	const boss = players.find((p) => p.role === "boss")!;
	const enemiesLeft = live.some((p) => p.role === "union" || p.role === "intern");
	let title = "";
	let text = "";
	if (live.length === 1 && live[0].role === "intern") {
		title = "Gana la Becaria";
		text = `${live[0].name} se queda con la empresa.`;
	} else if (boss.dead) {
		title = "Gana el Sindicato";
		text = "El Jefe ha caído. La plantilla celebra en la máquina de café.";
	} else if (!enemiesLeft) {
		title = "Gana la dirección";
		text = "El Jefe y su Secretario siguen en sus despachos.";
	} else if (me().dead) {
		title = "Te han despedido";
		text = `Te despidió ${me().killer}. Puedes empezar otra partida.`;
	}
	if (!title) return false;
	useLabStore.setState({ ended: { title, text } });
	log(`Fin de la partida: ${title}.`);
	publish();
	return true;
};

/* ───────────── Turnos ───────────── */

const startTurn = async () => {
	if (!running || useLabStore.getState().ended) return;
	const p = current();
	limits = { single: false, multi: false };
	deadline = Date.now() + TURN_SECONDS * 1000;
	pausedRemaining = null;

	if (p.blocked) {
		p.blocked = false;
		if (Math.random() < 0.25) {
			log(`${p.name} aguanta el laxante y juega su turno.`);
		} else {
			log(`${p.name} tiene un código marrón y pierde el turno.`);
			useLabStore.getState().pushEffect({ from: p.id, cardName: "Laxante", hits: [{ to: p.id, text: "Sin turno", tone: "neutral" }] });
			publish();
			await wait(1600);
			return nextTurn();
		}
	}

	draw(p, 2);
	publish();

	if (p.bot) {
		await playBot(p);
	} else {
		notify("Es tu turno. Has robado 2 cartas.", "default");
		// Si se acaba el tiempo, se termina solo
		timers.push(setTimeout(() => current() === p && !pending && endMyTurn(true), TURN_SECONDS * 1000 - 800));
	}
};

const nextTurn = async () => {
	if (!running || useLabStore.getState().ended) return;
	let guard = 0;
	do {
		turn = (turn + 1) % players.length;
		if (turn === 0) round += 1;
	} while (players[turn].dead && guard++ < players.length);
	await startTurn();
};

const endMyTurn = async (timeout = false) => {
	if (current().id !== myId) return;
	const m = me();
	// Si sobra mano, se descartan las últimas
	while (m.hand.length > MAX_HAND) m.hand.pop();
	useGameUIStore.getState().setSelectedCardId(null);
	log(timeout ? `Se acabó el tiempo de ${m.name}.` : `${m.name} termina su turno.`);
	publish();
	await nextTurn();
};

/* ───────────── Jugadas (comunes a ti y a los bots) ───────────── */

/** Resuelve un ataque simple. Si el objetivo eres tú, espera tu reacción. */
const attack = async (from: SimPlayer, target: SimPlayer, card: CardInstance) => {
	log(`${from.name} ataca a ${target.name} con ${card.name}.`);
	if (target.id === myId) {
		notify(`${from.name} te ataca. ¿Esquivas?`, "attack", "attack");
		pausedRemaining = Math.max(0, Math.round((deadline - Date.now()) / 1000));
		await new Promise<void>((resolve) => {
			pending = { from, resolve };
			publish();
			// Si no contestas, se acepta el golpe
			timers.push(setTimeout(() => pending && resolveMyReaction("accept"), 14000));
		});
		deadline = Date.now() + (pausedRemaining ?? 0) * 1000;
		pausedRemaining = null;
		publish();
		return;
	}
	if (target.hand.some((c) => c.card_id === 3) && Math.random() < 0.5) {
		takeCard(target, 3);
		log(`${target.name} lo esquiva.`);
		effect(from, card, [{ to: target.id, text: "Esquivado", tone: "neutral" }]);
	} else {
		effect(from, card, [hurt(target, from)]);
	}
	publish();
};

const resolveMyReaction = (reaction: "dodge" | "accept", cardId?: string) => {
	if (!pending) return false;
	const m = me();
	const { from, resolve } = pending;
	const card = makeCard(1);
	if (reaction === "dodge") {
		const i = m.hand.findIndex((c) => c.id === cardId && c.card_id === 3);
		if (i === -1) return false;
		m.hand.splice(i, 1);
		log(`${m.name} esquiva el ataque de ${from.name}.`);
		effect(from, card, [{ to: m.id, text: "Esquivado", tone: "neutral" }]);
	} else {
		effect(from, card, [hurt(m, from)]);
	}
	pending = null;
	resolve();
	return true;
};

const playCard = async (p: SimPlayer, card: CardInstance, targetId: string): Promise<boolean> => {
	const target = byId(targetId) ?? p;
	switch (card.card_id) {
		case 1: {
			if (target.id === p.id || target.dead || distance(p, target) > 1) return false;
			p.hand = p.hand.filter((c) => c.id !== card.id);
			if (p.id === myId) limits.single = true;
			await attack(p, target, card);
			break;
		}
		case 2: {
			p.hand = p.hand.filter((c) => c.id !== card.id);
			const h = heal(p);
			log(`${p.name} se toma un té.`);
			if (h) effect(p, card, [h]);
			break;
		}
		case 3:
			if (p.id === myId) notify("La Evasión solo sirve cuando te atacan.", "dodge");
			return false;
		case 4: {
			if (target.id === p.id || target.hand.length === 0) return false;
			p.hand = p.hand.filter((c) => c.id !== card.id);
			const stolen = target.hand.splice(Math.floor(Math.random() * target.hand.length), 1)[0];
			p.hand.push(stolen);
			log(`${p.name} roba una carta a ${target.name}.`);
			effect(p, card, [
				{ to: target.id, text: "−1 carta", tone: "bad" },
				{ to: p.id, text: "+1 carta", tone: "good" },
			]);
			break;
		}
		case 6: {
			if (target.id === p.id || target.blocked) return false;
			p.hand = p.hand.filter((c) => c.id !== card.id);
			target.blocked = true;
			log(`${p.name} le pone laxante en el café a ${target.name}.`);
			effect(p, card, [{ to: target.id, text: "Bloqueado", tone: "bad" }]);
			break;
		}
		case 7: {
			if (p.id === myId && limits.multi) return false;
			p.hand = p.hand.filter((c) => c.id !== card.id);
			if (p.id === myId) limits.multi = true;
			log(`${p.name} convoca una Inspección.`);
			const hits: LabHit[] = [];
			for (const o of alive().filter((x) => x.id !== p.id)) {
				if (o.bot && o.hand.some((c) => c.card_id === 3) && Math.random() < 0.4) {
					takeCard(o, 3);
					hits.push({ to: o.id, text: "Esquivado", tone: "neutral" });
				} else hits.push(hurt(o, p));
			}
			effect(p, card, hits);
			break;
		}
		case 8: {
			p.hand = p.hand.filter((c) => c.id !== card.id);
			log(`${p.name} invita a cañas: todo el mundo se relaja.`);
			effect(p, card, alive().map(heal).filter((h): h is LabHit => h !== null));
			break;
		}
		default:
			return false;
	}
	publish();
	checkEnd();
	return true;
};

/* ───────────── Bots ───────────── */

/** A quién prefiere atacar cada rol (sin hacer trampas: solo sabe quién es el Jefe) */
const pickTarget = (bot: SimPlayer, pool: SimPlayer[]) => {
	if (pool.length === 0) return null;
	const weight = (t: SimPlayer) => {
		if (bot.role === "union") return t.role === "boss" ? 4 : 1;
		if (bot.role === "boss" || bot.role === "secretary") return t.role === "boss" ? 0 : 2;
		return t.role === "boss" ? 1 : 2; // Becaria
	};
	const total = pool.reduce((n, t) => n + weight(t), 0);
	if (total === 0) return null;
	let r = Math.random() * total;
	for (const t of pool) {
		r -= weight(t);
		if (r <= 0) return t;
	}
	return pool[0];
};

const playBot = async (bot: SimPlayer) => {
	await wait(1400);
	const others = () => alive().filter((p) => p.id !== bot.id);

	// 1. Si va cargado de estrés, un té
	if (bot.stress >= bot.max - 1) {
		const tea = bot.hand.find((c) => c.card_id === 2);
		if (tea) {
			await playCard(bot, tea, bot.id);
			await wait(1500);
		}
	}
	// 2. Un ataque a alguien a su alcance
	const atk = bot.hand.find((c) => c.card_id === 1);
	const inRange = others().filter((t) => distance(bot, t) <= 1);
	const target = pickTarget(bot, inRange);
	if (atk && target && !useLabStore.getState().ended) {
		await playCard(bot, atk, target.id);
		await wait(1600);
	}
	// 3. A veces, laxante o robo
	const extra = bot.hand.find((c) => c.card_id === 6 || c.card_id === 4);
	const victim = pickTarget(bot, others());
	if (extra && victim && Math.random() < 0.45 && !useLabStore.getState().ended) {
		if (await playCard(bot, extra, victim.id)) await wait(1600);
	}
	// 4. De vez en cuando, inspección sorpresa
	const insp = bot.hand.find((c) => c.card_id === 7);
	if (insp && Math.random() < 0.3 && !useLabStore.getState().ended) {
		await playCard(bot, insp, bot.id);
		await wait(1600);
	}
	if (useLabStore.getState().ended) return;
	while (bot.hand.length > MAX_HAND) bot.hand.shift();
	log(`${bot.name} termina su turno.`);
	await wait(700);
	await nextTurn();
};

/* ───────────── Ver una animación suelta ───────────── */

export type Demo = "attack" | "tea" | "toast" | "shield" | "potato" | "inspection" | "equip" | "quit" | "dodge" | "steal" | "blow-stapler" | "blow-potato" | "blow-folder";
/** Tú · Contra ti · Entre ellos */
export type DemoCast = "me" | "against" | "others";

/** Enseña la animación sin tocar la partida simulada (salvo la pasiva, que se queda puesta) */
let dismissed: SimPlayer | null = null;

export const showDemo = (demo: Demo, cast: DemoCast) => {
	if (!running) return;
	// Quien murió en la prueba anterior vuelve a su sitio
	if (dismissed) Object.assign(dismissed, { dead: false, stress: 0 });
	dismissed = null;
	publish();
	/** Con un punto que recuperar, para que se vea */
	const recover = (cured: SimPlayer[]) => {
		cured.forEach((p) => (p.stress = Math.max(1, p.stress)));
		publish();
		play({ kind: "drink", drinkers: cured.map((p) => p.id), gear: cured.length > 1 ? "mug" : "cup" });
		cured.forEach((p) => p.stress--);
		publish();
	};
	const rivals = players.filter((p) => p.id !== myId && !p.dead);
	const [near, far] = [rivals[0] ?? me(), rivals.at(-1) ?? me()];
	const source = cast === "me" ? me() : cast === "against" ? far : near;
	const target = cast === "me" ? far : cast === "against" ? me() : far;
	const attackWith = (cardId: number, potato: boolean, result: "hit" | "dodged" | "shielded", targets = [target]) => {
		const hurt = result === "hit" ? targets : [];
		hurt.filter((p) => p.stress >= p.max - 1).forEach((p) => (p.stress = 0));
		publish();
		playAttack({ card_id: cardId, source: source.id, potato, targets: targets.map((p) => ({ id: p.id, result })) });
		hurt.forEach((p) => p.stress++);
		publish();
	};
	// Quien actúa solo: si es «contra ti», te pasa a ti
	const solo = cast === "others" ? near : cast === "against" ? far : me();

	switch (demo) {
		case "attack":
			return attackWith(1, false, "hit");
		case "potato":
			return attackWith(1, true, "hit");
		case "inspection":
			return attackWith(7, false, "hit", alive().filter((p) => p.id !== source.id));
		case "dodge":
			return attackWith(1, false, "dodged");
		case "shield":
			return attackWith(1, false, "shielded");
		case "tea":
			return recover([solo]);
		case "toast":
			return recover(alive());
		case "steal":
			return play({ kind: "steal", source: source.id, target: target.id });
		case "quit":
			solo.stress = solo.max;
			publish();
			dismissed = Object.assign(solo, { dead: true });
			return publish();
		case "equip":
			solo.perks = { ...NO_PERKS, has_luck: true };
			publish();
			return play({ kind: "equip", id: solo.id, perk: "has_luck" });
		default:
			return useLabStore.setState({ blow: { card_id: demo === "blow-folder" ? 7 : 1, potato: demo === "blow-potato", source: source.id, target: target.id } });
	}
};

/* ───────────── Arranque y parada ───────────── */

type Actions = ReturnType<typeof useGameActions.getState>;
let savedActions: Partial<Actions> | null = null;

export function startSimulation(playerId: string, playerName: string) {
	stopSimulation();
	running = true;
	myId = playerId;
	useLabStore.setState({ blow: null });
	turn = 0;
	round = 1;
	deckCount = 60;
	pending = null;
	useLabStore.setState({ ended: null, effects: [], notes: {} });
	useNotificationStore.getState().clearLogs();

	const bot = (id: string, name: string, role: SimPlayer["role"], max = 4): SimPlayer => ({ id, name, role, stress: 0, max, dead: false, blocked: false, killer: null, hand: [], bot: true });
	players = [
		{ ...bot(playerId, playerName, "secretary"), bot: false },
		bot("lab-marta", "Marta", "intern"),
		bot("lab-dani", "Dani", "boss", 5),
		bot("lab-lucia", "Lucía", "union"),
		bot("lab-pablo", "Pablo", "union"),
	];
	players.forEach((p) => draw(p, 3));
	// Para poder probar todo, empiezas con un poco de cada (+2 al robar = mano llena)
	me().hand = [makeCard(1), makeCard(3), makeCard(6)];

	// La partida real habla con el servidor; aquí resolvemos en local
	const actions = useGameActions.getState();
	savedActions = {
		playTurn: actions.playTurn,
		reactToAttack: actions.reactToAttack,
		reactToMultiAttack: actions.reactToMultiAttack,
		endTurn: actions.endTurn,
		discardCards: actions.discardCards,
		discardPerks: actions.discardPerks,
		resolveSabotage: actions.resolveSabotage,
	};
	useGameActions.setState({
		isActionLocked: false,
		playTurn: async (cardId, targetId) => {
			if (current().id !== myId || pending) return false;
			const card = me().hand.find((c) => c.id === cardId);
			if (!card) return false;
			const ok = await playCard(me(), card, targetId);
			if (!ok && card.card_id === 1) notify("Ese objetivo no está a tu alcance o ya has atacado.", "attack");
			return ok;
		},
		reactToAttack: async (reaction, cardId) => resolveMyReaction(reaction, cardId),
		reactToMultiAttack: async () => true,
		endTurn: async () => {
			await endMyTurn();
		},
		discardCards: async (ids) => {
			me().hand = me().hand.filter((c) => !ids.includes(c.id));
			useGameUIStore.getState().setIsDiscardMode(false);
			log(`${me().name} descarta ${ids.length} carta${ids.length === 1 ? "" : "s"}.`);
			publish();
		},
		discardPerks: async () => {},
		resolveSabotage: async () => {},
	});

	log("Empieza la partida de prueba. Eres Secretario: protege al Jefe (Dani).");
	publish();
	useGameStore.getState().setIsConnecting(false);
	timers.push(setTimeout(() => startTurn(), 300));
}

export function stopSimulation() {
	running = false;
	timers.forEach(clearTimeout);
	timers = [];
	if (pending) {
		pending.resolve();
		pending = null;
	}
	if (savedActions) {
		useGameActions.setState(savedActions);
		savedActions = null;
	}
	useGameUIStore.getState().setSelectedCardId(null);
	useGameStore.getState().resetGameData();
	useNotificationStore.getState().clearLogs();
}

// src/components/game/animations/scenes.ts
// Las animaciones de la mesa, cada una apuntada en su línea de tiempo (timeline.ts). Los instantes van en
// milisegundos, las distancias en unidades de la mesa y las posturas de los brazos, desde el hombro (limbs.ts).

import { key } from "../../../intro/stage";
import type { AttackTarget } from "../../../types/live-game";
import { playSound } from "../../../utils/sounds";
import type { Side } from "../../character/draw";
import { DRINKS, FX, GEAR, gearIn, gearSvg, grabbingHand, type Gear } from "../../character/gear";
import { reach, restHand, shoulderOf, type Point } from "../../character/limbs";
import { INK } from "../../character/paint";
import type { Actor } from "./actor";
import { disc, duck, DUCK_MS, elementTarget, hurt, HURT_MS, nudge, ring, shake, shield, sparks, type SceneTools } from "./effects";
import { arc, createTimeline, IN, LINEAR, OUT, SOFT, STILL, type Frame, type Target, type Timeline } from "./timeline";
import styles from "./Stage.module.css";

export type { SceneTools } from "./effects";

export interface Scene {
	length: number;
	draw: (t: number) => void;
	/** Lo que pasa una vez en su momento: sonidos, caras y cambios en las fichas */
	cues?: [number, () => void][];
	/** Deja como estaba lo que no es suyo, acabe o se corte */
	dispose?: () => void;
}

export type Weapon = "stapler" | "potato" | "folder";

const DEG = 180 / Math.PI;
/** Lo que se levanta el personaje para que se le vean los hombros */
const RAISE = 36;
/** La mano agarra por debajo del centro de lo que lleva */
const PALM = -4;

export const raise = (line: Timeline, actor: Actor, at: number) => line.play(actor.lift, at, 200, [{ y: 0 }, { y: -RAISE }], { hold: true });
export const lower = (line: Timeline, actor: Actor, at: number, ms = 200) => line.play(actor.lift, at, ms, [{ y: -RAISE }, { y: 0 }], { ease: SOFT });
const sideOf = (from: Actor, to: Point): 1 | -1 => (to.x < from.plate.x ? -1 : 1);
const armOf = (flip: number): Side => (flip > 0 ? "right" : "left");
/** Lo que lleva en la mano: el dibujo, y su centro desde la palma */
export const inHand = (gear: Gear, width: number, flip: number, dx = 0, dy = 0) => ({ markup: gearIn(gear, width, dx * flip, dy + PALM, flip), center: { x: dx * flip, y: dy + PALM } });

const finish = (line: Timeline, length: number, dispose?: () => void): Scene => ({ length, draw: line.draw, cues: line.cues, dispose });

/* ───────────── Atacar con la grapadora ───────────── */

const READY = { x: 44, y: -6, w: 0 }, WOUND = { x: 50, y: -43, w: -32 }, LOOSE = { x: 60, y: -40, w: 52 }, FOLLOW = { x: 58, y: 22, w: 100 };
/** Coge impulso, suelta y llega */
const THROW = { wind: 180, go: 510, loose: 586, hit: 876 };

function throwStapler(line: Timeline, from: Actor, to: Actor, result: AttackTarget["result"]) {
	const { u } = from, l = sideOf(from, to.plate), side = armOf(l), held = inHand("stapler", 88, l, 0, -10);
	const arm = line.arm(from, side, 0, { grip: held.markup });
	raise(line, from, 0);
	line.face(from, 0, "enfadado");
	arm.to(0, 180, [READY]);
	// El cuerpo acompaña al brazo: una sola inclinación, justo al lanzar
	line.play(from.body, THROW.wind, 260, [{}, { r: -l * 10, x: -l * 8 }], { ease: SOFT, hold: true });
	arm.to(THROW.wind, 230, [WOUND]);
	line.face(from, THROW.go, "grito");
	line.play(from.body, THROW.go, 520, [{ r: -l * 10, x: -l * 8, e: OUT }, { r: l * 11, x: l * 12, t: 0.26 }, { r: l * 11, x: l * 12, t: 0.5, e: SOFT }, {}]);

	arm.to(THROW.go, 260, [{ ...LOOSE, t: 0.36, e: OUT }, FOLLOW], LINEAR);
	const p = line.measure(THROW.loose, () => from.gripToScreen(side, held.center)), q = to.face;
	arm.release(THROW.loose);
	arm.drop(THROW.hit);
	lower(line, from, THROW.hit, 210);
	line.cue(THROW.go - 40, () => void playSound("throw"));

	const stapler = line.sprite(gearSvg("stapler"), 74 * u, 2);
	line.play(stapler, THROW.loose, THROW.hit - THROW.loose, arc(p, q, 50 * u, { r0: l * 40, r1: l * 720, s0: 0.66 }), { ease: LINEAR });
	if (result === "dodged") line.play(stapler, THROW.hit, 260, [{ ...q }, { x: q.x + l * 190 * u, y: q.y - 50 * u, r: l * 300, o: 0 }], { ease: LINEAR });
	if (result === "shielded") line.play(stapler, THROW.hit, 520, arc(q, { x: q.x - l * 130 * u, y: q.y + 200 * u }, 70 * u, { r1: -l * 540, s1: 0.8, fades: true }), { ease: LINEAR });
	return { hitAt: THROW.hit, duckAt: THROW.wind, side: l };
}

/* ───────────── El Lanzapatatas ───────────── */

const SHOT = { aim: 210, fire: 330, hit: 580 };

/** Lo sujeta con las dos manos contra el pecho; el arma, los brazos y él van por detrás del cartel */
export function holdLauncher(line: Timeline, actor: Actor, l: number, until: number) {
	const near = line.arm(actor, armOf(l), 0), far = line.arm(actor, armOf(-l), 0);
	const gun = gearIn("launcher", 214, 0, 0, -l), size = { w: 214, h: (214 * GEAR.launcher.h) / GEAR.launcher.w };
	const spot = { x: 150 + l * 50, y: 278 };
	const target: Target = {
		set: ({ x, y }) => actor.carry(gun, `translate(${(spot.x + x).toFixed(1)} ${(spot.y + y).toFixed(1)})`),
		clear: () => actor.carry(""),
	};
	raise(line, actor, 0);
	line.play(target, 0, 210, [{ y: 150 }, { y: 0 }], { hold: true });
	far.to(0, 210, [{ x: -34, y: 26 }]);
	near.to(0, 210, [{ x: 26, y: 44 }]);
	far.drop(until);
	near.drop(until);
	line.play(target, until, 200, [{ y: 0 }, { y: 170 }], { ease: IN });
	lower(line, actor, until, 210);
	return {
		/** El retroceso. Devuelve la boca del tubo */
		fire(at: number): Point {
			const muzzle = line.measure(at, () => actor.toScreen({ x: spot.x + l * size.w * 0.36, y: spot.y - size.h * 0.24 }));
			line.play(target, at, 260, [{ x: 0 }, { x: -l * 26, y: -6, t: 0.25 }, { x: 0 }], { hold: true });
			near.to(at, 260, [{ x: 14, y: 38, t: 0.25 }, { x: 26, y: 44 }]);
			far.to(at, 260, [{ x: -24, y: 24, t: 0.25 }, { x: -34, y: 26 }]);
			line.play(actor.body, at, 260, [{}, { x: -l * 14, r: -l * 7, t: 0.25 }, {}]);
			sparks(line, actor.u, at, muzzle, 5, gearSvg("puff"), 34, { reach: 55, spin: 0 });
			return muzzle;
		},
	};
}

function firePotato(line: Timeline, from: Actor, to: Actor, result: AttackTarget["result"]) {
	const { u } = from, l = sideOf(from, to.plate), q = to.face;
	line.face(from, 0, "enfadado");
	const gun = holdLauncher(line, from, l, SHOT.hit + 420);
	line.face(from, SHOT.aim, "grito");
	const muzzle = gun.fire(SHOT.fire);
	line.cue(SHOT.fire - 90, () => void playSound("launch"));
	const potato = line.sprite(gearSvg("potato"), 52 * u, 2);
	line.play(potato, SHOT.fire, SHOT.hit - SHOT.fire, arc(muzzle, q, 26 * u, { r1: l * 540 }), { ease: LINEAR });
	if (result === "dodged") line.play(potato, SHOT.hit, 260, [{ ...q }, { x: q.x + l * 260 * u, y: q.y - 20 * u, r: l * 400, o: 0 }], { ease: LINEAR });
	else {
		sparks(line, u, SHOT.hit, q, 10, disc("blob", FX.mash), 20, { reach: 120, fall: 50 });
		ring(line, u, SHOT.hit, q, 220, FX.mash);
		shake(line, SHOT.hit, 7 * u, 260);
	}
	return { hitAt: SHOT.hit, duckAt: 0, side: l };
}

/** Lo que le pasa a cada objetivo cuando llega el golpe. Devuelve cuándo ha acabado */
function receive(line: Timeline, tools: SceneTools, target: Actor, result: AttackTarget["result"], { hitAt, duckAt, side }: { hitAt: number; duckAt: number; side: number }) {
	line.face(target, 0, "susto");
	line.cue(hitAt - (result === "dodged" ? 60 : 0), () => void playSound(result === "hit" ? "hit" : result === "shielded" ? "blocked" : "miss"));
	if (result === "hit") {
		hurt(line, tools, target, hitAt, side);
		return hitAt + HURT_MS + 120;
	}
	if (result === "shielded") {
		shield(line, tools, target, hitAt - 240, hitAt, side);
		return hitAt + 670;
	}
	duck(line, target, duckAt, hitAt + 250);
	line.cue(hitAt, () => tools.reveal(target.id));
	return hitAt + 1060;
}

/* ───────────── Inspección: a todos les cae un expediente ───────────── */

function inspect(line: Timeline, tools: SceneTools, from: Actor, targets: { target: Actor; result: AttackTarget["result"] }[]) {
	const { u } = from;
	raise(line, from, 0);
	line.face(from, 0, "grito");
	const arm = line.arm(from, "right", 0, { grip: inHand("sheet", 44, 1, 0, -18).markup });
	arm.to(0, 150, [{ x: 38, y: -12, w: -20 }]);
	arm.to(150, 380, [{ x: 34, y: -62, w: 14, t: 0.4 }, { x: 24, y: -58, w: -14, t: 0.7 }, { x: 34, y: -62, w: 12 }], SOFT);
	line.cue(180, () => void playSound("throw"));

	const ends = targets.map(({ target, result }, i) => {
		// A quien se agacha le da tiempo antes de que caiga el suyo
		const at = 300 + i * 70 + (result === "dodged" ? 130 : 0), hitAt = at + 230;
		const isAway = result === "dodged";
		const q = { x: target.plate.x, y: isAway ? target.edge - 20 * u : target.edge - 128 * u };
		const folder = line.sprite(gearSvg("folder"), 116 * u, 2);
		line.play(folder, at, 230, [{ x: q.x, y: -70 * u, r: -14 }, { ...q, r: 5 }], { ease: IN });
		const way = i % 2 ? 1 : -1;
		line.play(folder, hitAt, 460, arc(q, { x: q.x + way * 90 * u, y: target.edge + 130 * u }, 40 * u, { r1: way * 200, fades: true }), { ease: LINEAR });
		sparks(line, u, hitAt, q, 4, gearSvg("sheet"), 26, { reach: 110, fall: 60 });
		if (isAway) nudge(line, target, hitAt);
		return receive(line, tools, target, result, { hitAt, duckAt: hitAt - DUCK_MS - 20, side: 0 });
	});
	const done = Math.max(...ends);
	arm.drop(done - 330);
	lower(line, from, done - 330, 210);
	return done;
}

export function attackScene(tools: SceneTools, source: string, weapon: Weapon, targets: AttackTarget[]): Scene | null {
	const from = tools.actor(source);
	const marks = targets.flatMap(({ id, result }) => {
		const target = id === source ? null : tools.actor(id);
		return target ? [{ target, result }] : [];
	});
	if (!from || !marks.length) return null;

	const line = createTimeline(tools.stage, tools.face);
	from.bringToFront();
	if (weapon === "folder") return finish(line, inspect(line, tools, from, marks));
	const [{ target, result }] = marks;
	const blow = (weapon === "potato" ? firePotato : throwStapler)(line, from, target, result);
	return finish(line, Math.max(receive(line, tools, target, result, blow), blow.hitAt + 640));
}

/* ───────────── Beber: el té y las cañas ───────────── */

const DRINK = { up: 180, mouth: 470, sip: 1080, down: 1380, end: 1460 };
/** Lo que se levanta al beber, en las medidas del personaje */
const DRINK_LIFT = 42;

/** Se lleva la taza o la jarra a la boca, da dos tragos y vuelve a su sitio */
export function drinkScene({ actor, reveal }: SceneTools, drinkers: string[], gear: "cup" | "mug"): Scene | null {
	const cast = drinkers.flatMap((id) => actor(id) ?? []);
	if (!cast.length) return null;
	const rest = restHand("right"), from = shoulderOf("right");
	const height = gear === "mug" ? 14 : 4;
	const turnOf = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x) * DEG + 90;
	return {
		length: DRINK.end,
		cues: [
			[DRINK.mouth - 40, () => void playSound("sip")],
			[DRINK.sip - 150, () => cast.forEach((one) => reveal(one.id))],
		],
		draw(t) {
			for (const one of cast) {
				const mouth: Point = { x: 150 + 42, y: one.arms.mouth + height }, unit = one.k / one.u;
				const gulp = t > DRINK.mouth && t < DRINK.sip ? Math.sin(((t - DRINK.mouth) / (DRINK.sip - DRINK.mouth)) * Math.PI * 4) : 0;
				const lift = key(t, [0, 0], [DRINK.up, -DRINK_LIFT, "out"], [DRINK.sip + 40, -DRINK_LIFT], [DRINK.end, 0]) - Math.abs(gulp) * 2.5;
				const lean = key(t, [DRINK.up, 0], [DRINK.mouth, -6], [DRINK.sip, -6], [DRINK.sip + 160, 0]);
				one.body.set({ ...STILL, x: -Math.sin(lean / DEG) * 29 * unit, y: lift * unit, r: lean }, t);
				if (t >= DRINK.down + 40) {
					one.limb("right", null);
					continue;
				}
				const { elbow, hand } = reach("right", {
					x: key(t, [0, rest.x], [DRINK.up, rest.x + 8], [DRINK.mouth, mouth.x], [DRINK.sip, mouth.x], [DRINK.down, rest.x]),
					y: key(t, [0, rest.y], [DRINK.up, 318], [DRINK.mouth, mouth.y], [DRINK.sip, mouth.y], [DRINK.down, rest.y]),
				});
				const upper = turnOf(from, elbow), fore = turnOf(elbow, hand);
				const tilt = key(t, [DRINK.up, 0], [DRINK.mouth, -18], [DRINK.sip - 60, -40], [DRINK.sip + 120, 0]);
				one.limb("right", [upper, fore - upper, tilt - fore], DRINKS[gear]);
			}
		},
	};
}

/* ───────────── Equiparse una pasiva ───────────── */

/** Lo que vuela la carta hasta clavarse */
const STICK = 780;

/** La carta da una vuelta en el aire encogiéndose, se queda un instante brillando y se clava en su hueco de un golpe */
export function equipScene(tools: SceneTools, id: string, slot: HTMLElement, image: string): Scene | null {
	const { stage } = tools;
	const seat = slot.closest<HTMLElement>("[data-lab-player]");
	if (!seat) return null;
	const line = createTimeline(stage, tools.face), actor = tools.actor(id), isMe = !actor;
	const box = slot.getBoundingClientRect(), place = seat.getBoundingClientRect();
	const face = isMe ? seat.querySelector<HTMLElement>("[data-face]") : null;
	const u = actor?.u ?? place.width / 212;
	const goal = { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width, h: box.height };
	const cards = isMe ? [...document.querySelectorAll("#mi-lado [data-slot]")].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.top < window.innerHeight - 20) : [];
	const mine = cards[Math.floor(cards.length / 2)];
	const start = mine ? { x: mine.left + mine.width / 2, y: mine.top + mine.height / 2, w: mine.width, h: mine.height } : { x: place.left + place.width / 2, y: place.top + place.height * 0.55, w: 40 * u, h: 57 * u };
	const l = goal.x < start.x ? -1 : 1, size = 100 * u;
	const up = mine ? { x: start.x, y: start.y - 62 * u, w: start.w * 1.1, h: start.h * 1.1 } : { x: place.left + place.width / 2, y: place.top + place.height * 0.6, w: 96 * u, h: 134 * u };
	const high = isMe ? { x: goal.x + 34 * u, y: goal.y - 104 * u } : { x: goal.x, y: goal.y + 34 * u };
	const middle = { x: (up.x + high.x) / 2, y: Math.min(up.y, high.y) - (isMe ? 46 : 4) * u, w: (up.w + size) / 2, h: (up.h + size) / 2 };

	const card = document.createElement("div");
	card.className = styles.card;
	card.innerHTML = `<i></i><img src="${image}" alt=""><div class="${styles.back}">${gearSvg("card")}</div><div class="${styles.shine}"></div>`;
	stage.append(card);
	const [strip, , back, shine] = card.children as unknown as HTMLElement[];
	const flying: Target = {
		set({ x, y, w, h, r, sx, sy, o, flip }, t) {
			const p = t / STICK;
			card.style.cssText = `visibility:visible;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;opacity:${o};transform:translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) perspective(900px) rotate(${r.toFixed(1)}deg) rotateY(${flip.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
			back.style.visibility = Math.abs(flip) > 90 && Math.abs(flip) < 270 ? "visible" : "hidden";
			strip.style.height = `${(16 * Math.min(1, Math.max(0, (0.6 - p) / 0.27))).toFixed(1)}%`;
			shine.style.transform = `translateX(${(-130 + 360 * Math.min(1, Math.max(0, (t - STICK * 0.6) / 230))).toFixed(0)}%) skewX(-18deg)`;
		},
		clear: () => (card.style.visibility = "hidden"),
	};
	line.play(flying, 0, STICK, [
		{ ...start, o: mine ? 1 : 0, e: OUT },
		{ ...up, r: -l * 7, t: 0.2, e: IN },
		{ ...middle, r: l * 9, flip: l * 180, t: 0.4, e: OUT },
		{ ...high, w: size, h: size, flip: l * 360, t: 0.62, e: SOFT },
		{ x: high.x + 2 * u, y: high.y - 12 * u, w: size * 1.1, h: size * 1.1, flip: l * 360, r: l * 4, t: 0.82, e: IN },
		{ ...goal, flip: l * 360, sx: 0.86, sy: 1.16 },
	]);
	for (let i = 0; i < 9; i++) {
		const at = STICK * (0.16 + i * 0.055);
		const p = line.measure(at, () => card.getBoundingClientRect());
		const o = { x: p.left + p.width * (0.2 + ((i * 0.37) % 0.6)), y: p.top + p.height * (0.2 + ((i * 0.53) % 0.6)) };
		line.fly(disc("speck", FX.spark), (6 + (i % 3) * 3) * u, at, 420, [{ ...o }, { x: o.x, y: o.y + 26 * u, s: 0.2, o: 0 }]);
	}

	// Se clava: el hueco bota, las demás pasivas saltan y el cartel lo nota
	const bump = elementTarget(slot);
	line.play(bump, STICK, 400, [{ sx: 1.7, sy: 0.7 }, { sx: 0.82, sy: 1.3, t: 0.28 }, { s: 1.16, t: 0.55 }, { s: 0.96, t: 0.78 }, { s: 1 }]);
	[...seat.querySelectorAll<HTMLElement>("[data-perk]")].filter((other) => other !== slot).reverse().forEach((other, i) =>
		line.play(elementTarget(other), STICK + 30 + i * 60, 300, [{ y: 0 }, { y: -11 * u, r: -8, t: 0.4 }, { y: 2 * u, t: 0.75 }, { y: 0 }]));
	ring(line, u, STICK, goal, 170, FX.spark);
	ring(line, u, STICK, goal, 90, FX.air, 240);
	sparks(line, u, STICK, goal, 9, gearSvg("star"), 19, { reach: 82, ms: 520, fall: 14 });
	shake(line, STICK, 3 * u, 130);
	const hop = { ms: 320, frames: (height: number): Frame[] => [{ y: 0, e: OUT }, { y: -height, t: 0.42, e: IN }, { y: 0 }] };
	if (actor) {
		nudge(line, actor, STICK, 9);
		line.play(actor.body, STICK, hop.ms, hop.frames(16));
	}
	if (face) line.play(elementTarget(face), STICK, hop.ms, hop.frames(face.clientHeight * 0.26));
	line.cue(0, () => tools.face(id, "confiado"));
	line.cue(STICK - 20, () => void playSound("equip"));

	return {
		...finish(line, STICK + 560, () => {
			slot.removeAttribute("data-stuck");
			slot.style.zIndex = "";
		}),
		draw(t) {
			line.draw(t);
			// La ficha solo enseña la pasiva cuando la carta ha llegado
			slot.toggleAttribute("data-stuck", t >= STICK);
			slot.style.zIndex = t >= STICK ? "4" : "";
		},
	};
}

/* ───────────── Robar una carta ───────────── */

/** Sale, agarra, carga la muñeca, lanza, la carta vuela, el brazo se recoge */
const STEAL = { out: 130, grab: 430, cock: 580, flick: 770, thrown: 815, back: 1105, home: 1375 };

/** El centro de las cartas de tu mano, si se ven */
function handSpot() {
	const cards = [...document.querySelectorAll("#mi-lado [data-slot]")].map((el) => el.getBoundingClientRect()).filter((box) => box.width && box.top < window.innerHeight - 20);
	const box = cards[Math.floor(cards.length / 2)];
	return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2, top: box.top, width: box.width } : null;
}

/** El brazo se estira hasta el rival, le quita la carta, se la lanza desde allí a quien roba y, con la carta ya en camino, se recoge */
export function stealScene(tools: SceneTools, source: string, target: string): Scene | null {
	const thief = tools.actor(source), victim = tools.actor(target);
	if (!thief || !victim) return null;
	const line = createTimeline(tools.stage, tools.face), { u, arms } = thief;
	const mine = victim.isMe || thief.isMe ? handSpot() : null;
	const l = sideOf(thief, victim.plate), side = armOf(l);
	const q = victim.isMe && mine ? { x: mine.x, y: mine.top + 8 * u } : { x: victim.plate.x - l * 30 * u, y: victim.edge + 14 * u };
	thief.bringToFront();
	line.face(thief, 0, "picaro");
	raise(line, thief, 0);
	const p = line.measure(210, () => thief.toScreen(shoulderOf(side)));

	// La manga: una curva que se dibuja desde el hombro
	const bend = { x: (p.x + q.x) / 2, y: Math.min(p.y, q.y) - 70 * u };
	const d = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${bend.x.toFixed(1)} ${bend.y.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
	const sleeve = document.createElement("div");
	sleeve.className = styles.sleeve;
	sleeve.innerHTML = `<svg fill="none" stroke-linecap="round"><path d="${d}" stroke="${INK}" stroke-width="${23 * u}"/><path d="${d}" stroke="${arms.sleeve}" stroke-width="${15 * u}"/></svg>`;
	tools.stage.append(sleeve);
	const paths = [...sleeve.querySelectorAll("path")], long = paths[0].getTotalLength();
	paths.forEach((path) => (path.style.strokeDasharray = `${long} ${long + 60}`));
	const cloth: Target = {
		set({ o }) {
			sleeve.style.visibility = "visible";
			paths.forEach((path) => (path.style.strokeDashoffset = (long * (1 - o)).toFixed(1)));
		},
		clear: () => (sleeve.style.visibility = "hidden"),
	};
	const steps = Array.from({ length: 25 }, (_, i) => paths[0].getPointAtLength((long * i) / 24));
	const points = steps.map((at, i) => {
		const next = steps[Math.min(24, i + 1)], last = steps[Math.max(0, i - 1)];
		return { x: at.x, y: at.y, r: Math.atan2(next.y - last.y, next.x - last.x) * DEG };
	});
	// Los giros seguidos: sin saltos al pasar de 180 a −180
	for (let i = 1; i < 25; i++) points[i].r += Math.round((points[i - 1].r - points[i].r) / 360) * 360;
	const end = points[24], up = Math.abs(points[12].r) > 90 ? -1 : 1;
	const at = (point: Frame, more: Frame = {}): Frame => ({ x: point.x, y: point.y, r: point.r, sx: 1, sy: up, ...more });

	/** El brazo de reposo se esconde mientras el largo está fuera */
	const stump: Target = { set: () => thief.limb(side, [180, 0, 0]), clear: () => thief.limb(side, null) };
	line.play(stump, STEAL.out, STEAL.home - STEAL.out, [{}, {}]);
	line.play(cloth, STEAL.out, 300, [{ o: 0 }, { o: 1 }], { ease: LINEAR, hold: true });
	line.play(cloth, STEAL.back, 270, [{ o: 1 }, { o: 0 }], { ease: LINEAR });

	const hand = line.sprite(grabbingHand(arms.skin), 44 * u, 3);
	line.play(hand, STEAL.out, 300, points.map((point) => at(point)), { ease: LINEAR, hold: true });
	line.play(hand, STEAL.grab, 150, [at(end), at(end, { sx: 1.16, sy: up * 0.74, t: 0.4 }), at(end)], { hold: true });
	line.play(hand, STEAL.cock, 190, [at(end), at(end, { r: end.r + 34 * l })], { ease: SOFT, hold: true });
	line.play(hand, STEAL.flick, 200, [at(end, { r: end.r + 34 * l }), at(end, { r: end.r - 46 * l, t: 0.4 }), at(end, { r: end.r - 38 * l })], { hold: true });
	line.play(hand, STEAL.back, 270, [...points].reverse().map((point) => at(point)), { ease: LINEAR });


	const width = 46 * u, big = victim.isMe && mine ? mine.width / width : 1, held = victim.isMe && mine ? 0.62 * big : 1;
	const card = line.sprite(gearSvg("card"), width, 1);
	const taken = { x: end.x, y: end.y + (big > 1 ? 40 * u : 0) }, grip = { x: end.x + Math.cos(end.r / DEG) * 12 * u, y: end.y + Math.sin(end.r / DEG) * 12 * u };
	line.play(card, STEAL.grab, 150, [{ ...taken, s: big }, { ...grip, s: (big + held) / 2, r: l * 4 }]);
	const cocked = { x: grip.x + l * 9 * u, y: grip.y + 5 * u, s: held, r: l * 30 };
	line.play(card, STEAL.cock, 235, [{ ...grip, s: (big + held) / 2, r: l * 4 }, { ...cocked, t: 0.81 }, cocked], { ease: SOFT });
	const goal = thief.isMe && mine ? { x: mine.x, y: mine.y, s: mine.width / width } : { x: thief.plate.x, y: thief.plate.y, s: 40 / 46 };
	const flight = thief.isMe ? 640 : 480, landed = STEAL.thrown + flight, spin = thief.isMe ? 360 : 200;
	line.play(card, STEAL.thrown, flight, Array.from({ length: 19 }, (_, i) => {
		const t = i / 18, v = SOFT(t);
		return { x: grip.x + (goal.x - grip.x) * v, y: grip.y + (goal.y - grip.y) * v - 4 * 58 * u * t * (1 - t), r: l * 30 * (1 - v) + spin * v, s: held + (goal.s - held) * v, o: i === 18 ? 0 : 1 };
	}), { ease: LINEAR });

	line.face(victim, STEAL.grab, "susto");
	line.play(victim.body, STEAL.grab, 260, [{ y: 0 }, { y: -12, t: 0.4 }, { y: 0 }]);
	line.face(victim, STEAL.flick, "enfadado");
	line.play(thief.body, STEAL.flick, 420, [{}, { r: l * 5, t: 0.3 }, { r: -l * 5, t: 0.6 }, {}]);
	lower(line, thief, STEAL.home);
	line.face(thief, landed, "alivio");
	if (!thief.isMe) nudge(line, thief, landed, 3);
	line.cue(STEAL.out, () => void playSound("throw"));
	line.cue(STEAL.grab, () => void playSound("grab"));
	line.cue(STEAL.flick, () => void playSound("flick"));
	line.cue(landed - 20, () => void playSound("grab"));
	return finish(line, landed + 420);
}

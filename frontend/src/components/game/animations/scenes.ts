// src/components/game/animations/scenes.ts
// Las animaciones de la mesa, cada una como un dibujo que depende solo del tiempo (en milisegundos).

import { clamp, key, layer, type Layer } from "../../../intro/stage";
import type { AttackTarget } from "../../../types/live-game";
import { t as text } from "../../../i18n";
import { playSound } from "../../../utils/sounds";
import type { Side } from "../../character/draw";
import { GEAR, gearSvg, type Gear } from "../../character/gear";
import { FOREARM, forearm, restForearm, restHand, shoulderOf, type Point } from "../../character/limbs";
import { INK } from "../../character/paint";
import type { Actor } from "./actor";
import styles from "./Stage.module.css";

export interface Scene {
	length: number;
	draw: (t: number) => void;
	/** Lo que pasa una vez en su momento: sonidos y cambios en las fichas */
	cues?: [number, () => void][];
	/** Deja como estaba lo que no es suyo, acabe o se corte */
	dispose?: () => void;
}

export interface SceneTools {
	/** La capa donde se dibuja lo que vuela, en píxeles de pantalla */
	stage: HTMLElement;
	actor: (id: string) => Actor | null;
	/** Deja de retener a alguien: ya se puede ver lo que le ha pasado */
	reveal: (id: string) => void;
}

/** Lo que se levanta el personaje para usar los brazos, en sus medidas */
const LIFT = 42;
const DEG = 180 / Math.PI;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixPoint = (a: Point, b: Point, k: number): Point => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
const angleOf = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
/** La cara, que es donde se apunta */
const HEAD: Point = { x: 150, y: 200 };
const chestOf = (actor: Actor) => actor.toScreen(HEAD);

/** Un dibujo suelto sobre la mesa, del tamaño que tendría en la mano de `actor` */
const prop = (stage: HTMLElement, gear: Gear, k: number, scale = 1): Layer => {
	const size = 130 * k * scale;
	return layer(stage, gearSvg(gear, 130), size, size, 0.5, 0.5, "position:absolute;left:0;top:0");
};

/* ───────────── Atacar y esquivar ───────────── */

const THROW = { up: 140, wound: 470, release: 560, down: 1010, end: 1200 };
/** Quien esquiva ya está abajo antes de que salga de la mano */
const DUCK = { start: 190, down: THROW.release - 70 };
const flightTime = (a: Point, b: Point) => clamp(Math.hypot(b.x - a.x, b.y - a.y) * 0.55, 230, 420);

/** El lanzamiento: atrás con el brazo y una sola inclinación hacia delante, justo al soltar */
function thrower(actor: Actor, aim: Point, gear: Gear) {
	const from = chestOf(actor);
	const flip = aim.x >= from.x ? 1 : -1;
	const side: Side = flip > 0 ? "right" : "left";
	const shoulder = shoulderOf(side);
	const rest = restHand(side);
	const wound: Point = { x: shoulder.x + flip * 36, y: shoulder.y - 54 };
	// Hacia abajo el brazo se perdería detrás del cartel: suelta por encima de la mesa
	const slope = clamp(Math.atan2(aim.y - from.y, Math.abs(aim.x - from.x)), -1.25, -0.22);
	const out: Point = { x: shoulder.x + flip * Math.cos(slope) * 73, y: shoulder.y + Math.sin(slope) * 73 };

	const pose = (t: number) =>
		actor.pose({
			x: flip * key(t, [THROW.up, 0], [THROW.wound, -9, "out"], [THROW.release, 11, "in"], [THROW.release + 170, 11], [THROW.down, 0]),
			y: key(t, [0, 0], [THROW.up, -LIFT, "out"], [THROW.release + 170, -LIFT], [THROW.down, 0]),
			turn: flip * key(t, [THROW.up, 0], [THROW.wound, -9, "out"], [THROW.release, 11, "in"], [THROW.release + 170, 11], [THROW.down, 0]),
		});
	const hand = (t: number): Point => ({
		x: key(t, [0, rest.x], [THROW.up, rest.x + flip * 8], [THROW.wound, wound.x, "out"], [THROW.release, out.x, "in"], [THROW.release + 170, out.x], [THROW.down, rest.x]),
		y: key(t, [0, rest.y], [THROW.up, rest.y - 30], [THROW.wound, wound.y, "out"], [THROW.release, out.y, "in"], [THROW.release + 170, out.y], [THROW.down, rest.y]),
	});
	const drawing = `<g transform="scale(0.86)">${GEAR[gear]}</g>`;

	pose(THROW.release);
	const muzzle = actor.toScreen(out);
	pose(0);
	return {
		muzzle,
		draw(t: number) {
			pose(t);
			const limb = actor.limb(side, t < THROW.end - 60 ? hand(t) : null);
			const turn = key(t, [THROW.up, 0], [THROW.wound, -32, "out"], [THROW.release, 5, "in"]);
			actor.grip(side, t < THROW.release ? drawing : "", limb ? `translate(${limb.hand.x.toFixed(1)} ${limb.hand.y.toFixed(1)}) scale(${flip} 1) rotate(${turn.toFixed(1)})` : "");
		},
	};
}

/** El Lanzapatatas, al hombro y con las dos manos */
function launcher(actor: Actor, aim: Point) {
	const from = chestOf(actor);
	const flip = aim.x >= from.x ? 1 : -1;
	const slope = clamp(Math.atan2(aim.y - from.y, Math.abs(aim.x - from.x)), -0.9, 0.16);
	const front: Side = flip > 0 ? "right" : "left", back: Side = flip > 0 ? "left" : "right";
	const at = (t: number) => {
		const kick = key(t, [THROW.release, 0], [THROW.release + 50, 15, "out"], [THROW.release + 260, 0]);
		const turn = key(t, [THROW.up, 0.5], [THROW.wound - 60, slope, "out"], [THROW.release + 170, slope], [THROW.down, 0.5]);
		return {
			x: 150 + flip * (16 - Math.cos(turn) * kick),
			y: key(t, [0, 390], [THROW.up + 120, 270, "out"], [THROW.release + 200, 270], [THROW.down, 390]) - Math.sin(turn) * kick,
			turn,
		};
	};
	/** De las medidas del tubo a las del personaje */
	const point = (t: number, x: number, y: number): Point => {
		const tube = at(t), c = Math.cos(tube.turn), s = Math.sin(tube.turn);
		return { x: tube.x + flip * (x * c - y * s), y: tube.y + x * s + y * c };
	};
	const pose = (t: number) =>
		actor.pose({
			x: flip * key(t, [THROW.up, 0], [THROW.wound, -7, "out"], [THROW.release, 9, "in"], [THROW.release + 170, 9], [THROW.down, 0]),
			y: key(t, [0, 0], [THROW.up, -LIFT, "out"], [THROW.release + 200, -LIFT], [THROW.down, 0]),
			turn: flip * key(t, [THROW.up, 0], [THROW.wound, -6, "out"], [THROW.release, 7, "in"], [THROW.release + 170, 7], [THROW.down, 0]),
		});

	pose(THROW.release);
	const muzzle = actor.toScreen(point(THROW.release, 72, 0));
	pose(0);
	return {
		muzzle,
		draw(t: number) {
			pose(t);
			const tube = at(t), isUp = t > 40 && t < THROW.end - 60;
			actor.grip("body", isUp ? GEAR.launcher : "", `translate(${tube.x.toFixed(1)} ${tube.y.toFixed(1)}) scale(${flip} 1) rotate(${(tube.turn * DEG).toFixed(1)})`);
			actor.limb(front, isUp ? point(t, 36, 26) : null);
			actor.limb(back, isUp ? point(t, -16, 26) : null);
		},
	};
}

export function attackScene({ stage, actor, reveal }: SceneTools, source: string, weapon: "stapler" | "potato" | "folder", targets: AttackTarget[]): Scene | null {
	const from = actor(source);
	const marks = targets.flatMap(({ id, result }) => {
		const target = id === source ? null : actor(id);
		return target ? [{ id, result, target, at: chestOf(target) }] : [];
	});
	if (!from || !marks.length) return null;

	const aim: Point = { x: marks.reduce((sum, mark) => sum + mark.at.x, 0) / marks.length, y: marks.reduce((sum, mark) => sum + mark.at.y, 0) / marks.length };
	const shooter = weapon === "potato" ? launcher(from, aim) : thrower(from, aim, weapon);
	const smoke = weapon === "potato" ? prop(stage, "puff", from.k, 1.5) : null;
	const cues: [number, () => void][] = [
		[THROW.wound - 60, () => void playSound(weapon === "potato" ? "launch" : "throw")],
	];

	const shots = marks.map((mark) => {
		const { target, at, result } = mark;
		const flight = flightTime(shooter.muzzle, at);
		const hitAt = THROW.release + flight;
		const flip = at.x >= shooter.muzzle.x ? 1 : -1;
		const item = prop(stage, weapon, mix(from.k, target.k, 0.5), 0.8);
		const splash = result === "dodged" ? null : prop(stage, result === "shielded" ? "shield" : "burst", target.k, result === "shielded" ? 1.5 : 1.35);
		const arc = Math.min(70, Math.hypot(at.x - shooter.muzzle.x, at.y - shooter.muzzle.y) * 0.16);
		// La que falla sigue recta hasta salir de la pantalla
		const past = 1 + Math.max(1, (window.innerWidth + 200) / Math.max(200, Math.hypot(at.x - shooter.muzzle.x, at.y - shooter.muzzle.y)));
		cues.push([hitAt - (result === "dodged" ? 40 : 0), () => {
			void playSound(result === "hit" ? "hit" : result === "shielded" ? "blocked" : "miss");
			reveal(mark.id);
		}]);

		return {
			ends: result === "dodged" ? hitAt + 820 : hitAt + 620,
			draw(t: number) {
				const k = (t - THROW.release) / flight;
				const spin = weapon === "potato" ? k * 520 : k * 340;
				if (t < THROW.release) item.hide();
				else if (k <= 1 || result === "dodged") {
					const p = mixPoint(shooter.muzzle, at, k);
					if (k > past) item.hide();
					else item.put(p.x, p.y - Math.sin(clamp(k) * Math.PI) * arc, flip * spin);
				} else {
					// Rebota y cae a la mesa
					const fall = (t - hitAt) / 1000;
					item.put(at.x - flip * 150 * fall, at.y - 190 * fall + 900 * fall * fall, flip * (340 - fall * 420), 1, 1, key(fall, [0.2, 1], [0.42, 0]));
				}

				if (result === "dodged") {
					const down = target.depth;
					target.pose({ y: key(t, [DUCK.start, 0], [DUCK.start + 70, -10, "out"], [DUCK.down, down, "in"], [hitAt + 330, down], [hitAt + 640, 0, "back"]) });
					return;
				}
				const since = t - hitAt;
				if (result === "shielded") {
					target.pose({ x: flip * key(since, [0, 0], [60, 5, "out"], [260, 0]) });
					const size = key(t, [hitAt - 130, 0], [hitAt - 20, 1, "back"], [hitAt, 1], [hitAt + 60, 1.12], [hitAt + 180, 1], [hitAt + 430, 1], [hitAt + 560, 0, "in"]);
					splash!.put(at.x, at.y + 26 * target.k, 0, size);
					return;
				}
				target.pose({
					x: flip * key(since, [0, 0], [70, 17, "out"], [240, -5], [380, 0]),
					y: key(since, [0, 0], [70, -4, "out"], [240, 0]),
					turn: flip * key(since, [0, 0], [70, 13, "out"], [240, -4], [400, 0]),
				});
				splash!.put(at.x, at.y, flip * 8, key(since, [0, 0.4], [80, 1.1, "out"], [150, 1]), undefined, since < 0 ? 0 : key(since, [190, 1], [330, 0]));
			},
		};
	});

	return {
		length: Math.max(THROW.end, ...shots.map((shot) => shot.ends)),
		cues,
		draw(t) {
			shooter.draw(t);
			const since = t - THROW.release;
			smoke?.put(shooter.muzzle.x, shooter.muzzle.y - since * 0.03, since * 0.05, key(since, [0, 0.4], [240, 1.2, "out"]), undefined, since < 0 ? 0 : key(since, [60, 0.95], [420, 0]));
			shots.forEach((shot) => shot.draw(t));
		},
	};
}

/* ───────────── Beber ───────────── */

const DRINK = { up: 180, mouth: 470, sip: 1080, down: 1380, end: 1460 };

export function drinkScene({ actor, reveal }: SceneTools, drinkers: string[], gear: "cup" | "mug"): Scene | null {
	const cast = drinkers.flatMap((id) => actor(id) ?? []);
	if (!cast.length) return null;
	const rest = restHand("right");
	const height = gear === "mug" ? 14 : 4;
	return {
		length: DRINK.end,
		cues: [
			[DRINK.mouth - 40, () => void playSound("sip")],
			[DRINK.sip - 150, () => cast.forEach((one) => reveal(one.id))],
		],
		draw(t) {
			for (const one of cast) {
				const mouth: Point = { x: 150 + 42, y: one.arms.mouth + height };
				const gulp = t > DRINK.mouth && t < DRINK.sip ? Math.sin(((t - DRINK.mouth) / (DRINK.sip - DRINK.mouth)) * Math.PI * 4) : 0;
				one.pose({
					y: key(t, [0, 0], [DRINK.up, -LIFT, "out"], [DRINK.sip + 40, -LIFT], [DRINK.end, 0]) + Math.abs(gulp) * -2.5,
					turn: key(t, [DRINK.up, 0], [DRINK.mouth, -6], [DRINK.sip, -6], [DRINK.sip + 160, 0]),
				});
				const limb = one.limb("right", t < DRINK.down + 40 ? {
					x: key(t, [0, rest.x], [DRINK.up, rest.x + 8], [DRINK.mouth, mouth.x], [DRINK.sip, mouth.x], [DRINK.down, rest.x]),
					y: key(t, [0, rest.y], [DRINK.up, 318], [DRINK.mouth, mouth.y], [DRINK.sip, mouth.y], [DRINK.down, rest.y]),
				} : null);
				const tilt = key(t, [DRINK.up, 0], [DRINK.mouth, -18], [DRINK.sip - 60, -40], [DRINK.sip + 120, 0]);
				one.grip("right", limb ? `<g transform="translate(-26 0)">${GEAR[gear]}</g>` : "", limb ? `translate(${limb.hand.x.toFixed(1)} ${limb.hand.y.toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(1.2)` : "");
			}
		},
	};
}

/* ───────────── Equiparse una pasiva ───────────── */

const EQUIP = { show: 170, go: 330, stick: 660, hop: 860, end: 1040 };

export function equipScene({ stage, actor }: SceneTools, id: string, slot: HTMLElement, image?: string): Scene | null {
	const seat = slot.closest<HTMLElement>("[data-lab-player]");
	if (!seat) return null;
	const body = actor(id);
	const face = body ? null : seat.querySelector<SVGSVGElement>("svg[data-face]");
	const box = slot.getBoundingClientRect(), place = seat.getBoundingClientRect();
	const goal: Point = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
	// Sale de su cartel, sin taparle la cara
	const start: Point = { x: place.left + place.width / 2, y: place.top + place.height * 0.45 };
	const width = clamp(place.width * 0.34, 38, 76);
	const card = layer(stage, image ? `<div class="${styles.card}"><img src="${image}" alt=""></div>` : `<div class="${styles.card}"></div>`, width, width * 1.3, 0.5, 0.5, "position:absolute;left:0;top:0");
	const small = box.height / (width * 1.3);
	const nail = layer(stage, `<svg viewBox="-50 -50 100 100" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M0-34V-47M24-24L33-33M34 0H47M24 24L33 33M0 34V47M-24 24L-33 33M-34 0H-47M-24-24L-33-33"/></svg>`, box.width * 2.3, box.width * 2.3, 0.5, 0.5, "position:absolute;left:0;top:0");
	return {
		length: EQUIP.end,
		cues: [[EQUIP.stick - 20, () => void playSound("equip")]],
		draw(t) {
			const k = key(t, [EQUIP.go, 0], [EQUIP.stick, 1, "in"]);
			const p = mixPoint(start, goal, k);
			card.put(p.x, p.y - Math.sin(k * Math.PI) * 26, key(t, [0, -10], [EQUIP.show, 4], [EQUIP.go, -3], [EQUIP.stick, 0]), t < EQUIP.go ? key(t, [0, 0], [EQUIP.show, 1.12, "back"], [EQUIP.go, 1.12]) : key(t, [EQUIP.go, 1.12], [EQUIP.stick, small, "in"]), undefined, t < EQUIP.stick + 40 ? 1 : 0);
			nail.put(goal.x, goal.y, 0, key(t, [EQUIP.stick, 0.6], [EQUIP.stick + 130, 1.05, "out"]), undefined, t < EQUIP.stick ? 0 : key(t, [EQUIP.stick + 90, 1], [EQUIP.stick + 230, 0]));

			// Un solo bote, al clavarse
			const hop = t > EQUIP.stick && t < EQUIP.hop ? Math.sin(((t - EQUIP.stick) / (EQUIP.hop - EQUIP.stick)) * Math.PI) : 0;
			const squash = key(t, [EQUIP.hop, 0], [EQUIP.hop + 50, 1, "out"], [EQUIP.end, 0]);
			body?.pose({ y: -24 * hop, sx: 1 + 0.035 * squash, sy: 1 - 0.05 * squash });
			if (face) face.style.transform = `translateY(${(-face.clientHeight * 0.26 * hop).toFixed(1)}px) scale(${(1 + 0.05 * squash).toFixed(3)}, ${(1 - 0.07 * squash).toFixed(3)})`;
			// La ficha solo enseña la pasiva cuando la carta ha llegado
			slot.toggleAttribute("data-stuck", t >= EQUIP.stick);
		},
		dispose() {
			slot.removeAttribute("data-stuck");
			if (face) face.style.transform = "";
		},
	};
}

/* ───────────── Robar una carta ───────────── */

const STEAL = { up: 140, arrive: 500, grab: 610, cock: 860, flick: 940, back: 1060, home: 1360, end: 1520 };
const CARD_FLIGHT = 430;

export function stealScene({ stage, actor }: SceneTools, source: string, target: string): Scene | null {
	const thief = actor(source), victim = actor(target);
	if (!thief || !victim) return null;
	const { k, arms } = thief;
	const spot: Point = { x: victim.plate.x, y: victim.edge + (victim.plate.y - victim.edge) * 0.9 };
	const flip = spot.x >= thief.plate.x ? 1 : -1;
	const side: Side = flip > 0 ? "right" : "left";
	const shoulder = shoulderOf(side);
	const card = prop(stage, "card", k, 1.05);
	const arm = layer(stage, `<svg width="100%" height="100%" overflow="visible" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"><defs>${arms.defs}</defs><g data-tube><path/><path stroke="${arms.elbow}"/></g><g data-fore>${forearm(arms, side)}</g></svg>`, 1, 1, 0, 0, "position:absolute;left:0;top:0;overflow:visible");
	const [outline, inside] = arm.el.querySelectorAll<SVGPathElement>("[data-tube] path");
	const fore = arm.el.querySelector<SVGGElement>("[data-fore]")!;
	outline.setAttribute("stroke-width", String(26.4 * k));
	inside.setAttribute("stroke-width", String(17.6 * k));
	// El antebrazo empieza en el codo: desde ahí gira
	const elbow = { x: restHand(side).x + (side === "left" ? 2.5 : -2.5), y: 315 };
	const pose = (t: number) =>
		thief.pose({
			x: flip * key(t, [0, 0], [STEAL.arrive, 10, "out"], [STEAL.back, 10], [STEAL.home, 0]),
			y: key(t, [0, 0], [STEAL.up, -LIFT, "out"], [STEAL.home, -LIFT], [STEAL.end, 0]),
			turn: flip * key(t, [STEAL.up, 0], [STEAL.arrive, 9, "out"], [STEAL.back, 9], [STEAL.home, 0]),
		});
	const landing: Point = { x: thief.plate.x, y: thief.plate.y };
	/** Donde estaba la mano al soltar la carta */
	let thrownFrom = spot;

	return {
		length: STEAL.end,
		cues: [
			[STEAL.up, () => void playSound("throw")],
			[STEAL.arrive, () => void playSound("grab")],
			[STEAL.flick - 30, () => void playSound("flick")],
			[STEAL.flick + CARD_FLIGHT - 20, () => void playSound("grab")],
		],
		draw(t) {
			pose(t);
			const root = thief.toScreen(shoulder);
			const reachOut = key(t, [STEAL.up - 40, 0], [STEAL.arrive, 1, "out"], [STEAL.back, 1], [STEAL.home, 0, "io"]);
			const isOut = t > STEAL.up - 40 && t < STEAL.home;
			thief.hideArm(side, isOut);
			if (isOut) {
				const near = thief.toScreen({ x: shoulder.x + flip * 30, y: shoulder.y + 6 });
				const aim = angleOf(root, spot);
				// Tira de la carta un poco hacia arriba antes de lanzarla
				const lift = key(t, [STEAL.grab, 0], [STEAL.cock, 26 * k, "out"], [STEAL.flick, 12 * k, "in"], [STEAL.back, 0]);
				const wrist = mixPoint(near, { x: spot.x - Math.cos(aim) * FOREARM * k * 0.4, y: spot.y - Math.sin(aim) * FOREARM * k * 0.4 - lift }, reachOut);
				// La muñeca se carga hacia el rival y suelta hacia quien roba
				const bend = flip * key(t, [STEAL.grab, 0], [STEAL.cock, 34, "out"], [STEAL.flick, -62, "in"], [STEAL.back, -30], [STEAL.home, 0]);
				const joint: Point = { x: wrist.x - Math.cos(aim) * FOREARM * k, y: wrist.y - Math.sin(aim) * FOREARM * k };
				const sag = Math.hypot(joint.x - root.x, joint.y - root.y) * 0.08;
				const middle: Point = { x: (root.x + joint.x) / 2, y: (root.y + joint.y) / 2 - sag };
				const d = `M${root.x.toFixed(1)} ${root.y.toFixed(1)}Q${middle.x.toFixed(1)} ${middle.y.toFixed(1)} ${joint.x.toFixed(1)} ${joint.y.toFixed(1)}`;
				outline.setAttribute("d", d);
				inside.setAttribute("d", d);
				const turn = (angleOf(middle, joint) - restForearm(side)) * DEG + bend;
				fore.setAttribute("transform", `translate(${joint.x.toFixed(1)} ${joint.y.toFixed(1)}) scale(${k.toFixed(4)}) rotate(${turn.toFixed(1)}) translate(${-elbow.x} ${-elbow.y})`);
				arm.put(0, 0);

				const hand = angleOf(middle, joint) + bend / DEG;
				const held: Point = { x: joint.x + Math.cos(hand) * (FOREARM + 13) * k, y: joint.y + Math.sin(hand) * (FOREARM + 13) * k };
				if (t >= STEAL.arrive && t < STEAL.flick) card.put(held.x, held.y, hand * DEG + 90);
				if (t < STEAL.flick) thrownFrom = held;
			} else arm.hide();

			if (t >= STEAL.flick) {
				const p = clamp((t - STEAL.flick) / CARD_FLIGHT);
				const at = mixPoint(thrownFrom, landing, key(p, [0, 0], [1, 1, "lin"]));
				const height = Math.min(110, Math.hypot(landing.x - thrownFrom.x, landing.y - thrownFrom.y) * 0.22);
				if (p < 1) card.put(at.x, at.y - Math.sin(p * Math.PI) * height, -flip * p * 540, key(p, [0.8, 1], [1, 0.7]));
				else card.hide();
			}
			// A quien roban se le va la mano detrás de la carta
			victim.pose({ x: -flip * key(t, [STEAL.grab, 0], [STEAL.cock, 5], [STEAL.back, 0]), y: key(t, [STEAL.arrive, 0], [STEAL.arrive + 80, -6, "out"], [STEAL.arrive + 220, 0]) });
		},
	};
}

/* ───────────── La olla a presión ───────────── */

const QUIT = { sign: 900, planted: 1080, hide: 1750, gone: 2030, out: 2380, end: 2700 };

/** Suena la olla, pone el cartel y se esconde. Quien se va no hace nada más */
export function quitScene({ stage, actor, reveal }: SceneTools, ids: string[]): Scene | null {
	const cast = ids.flatMap((id) => actor(id) ?? []);
	if (!cast.length) return null;
	const signs = cast.map((one) => {
		const width = Math.max(58, 190 * one.k);
		const sign = layer(stage, "", width, width * 0.44, 0.5, 1, "position:absolute;left:0;top:0");
		const label = document.createElement("div");
		label.className = styles.sign;
		label.style.fontSize = `${width * 0.255}px`;
		label.textContent = text("game:stage.quit");
		sign.el.append(label);
		return { one, sign, width };
	});
	return {
		length: QUIT.end,
		cues: [
			[0, () => void playSound("pressure")],
			[QUIT.planted - 20, () => void playSound("plant")],
			[QUIT.gone + 40, () => cast.forEach((one) => reveal(one.id))],
		],
		draw(t) {
			for (const { one, sign, width } of signs) {
				const planted = one.edge + width * 0.13;
				// Lo justo para plantarlo de golpe, sin taparse la cara
				const above = one.edge - 14 * one.k;
				// El borde del cartel en las medidas del personaje, para que las manos lo sigan
				const bottom = key(t, [QUIT.sign - 260, one.edge + width * 0.5], [QUIT.sign, above, "out"], [QUIT.planted, planted, "in"]);
				one.pose({
					y: key(t, [QUIT.sign - 260, 0], [QUIT.sign, -LIFT, "out"], [QUIT.planted + 200, -LIFT], [QUIT.hide, -LIFT + 12], [QUIT.gone, one.depth, "in"], [QUIT.out, one.depth], [QUIT.end, 0, "out"]),
				});
				const isHeld = t > QUIT.sign - 240 && t < QUIT.planted + 240;
				for (const side of ["left", "right"] as const) {
					const hand = one.toBody({ x: one.plate.x + (side === "left" ? -1 : 1) * width * 0.36, y: bottom - width * 0.4 });
					one.limb(side, isHeld ? hand : null);
				}
				if (t < QUIT.sign - 240) sign.hide();
				else sign.put(one.plate.x, bottom, key(t, [QUIT.sign, -5], [QUIT.planted, -2, "in"]), 1, key(t, [QUIT.planted, 1], [QUIT.planted + 50, 0.88, "out"], [QUIT.planted + 160, 1]), key(t, [QUIT.out - 160, 1], [QUIT.out, 0]));
			}
		},
	};
}

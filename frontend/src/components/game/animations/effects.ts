// src/components/game/animations/effects.ts
// Lo que se repite de una animación a otra: chispas, ondas, sacudidas, el golpe que se lleva alguien y su recuperación.
// Los instantes van en milisegundos y las distancias, en unidades de la mesa (actor.u).

import { rnd } from "../../../intro/stage";
import type { Mood } from "../../character/pieces";
import { FX, gearSvg } from "../../character/gear";
import type { Point } from "../../character/limbs";
import type { Actor } from "./actor";
import { IN, LINEAR, OUT, SOFT, type Frame, type Target, type Timeline } from "./timeline";
import styles from "./Stage.module.css";

export interface SceneTools {
	/** La capa donde se dibuja lo que vuela, en píxeles de pantalla */
	stage: HTMLElement;
	actor: (id: string) => Actor | null;
	/** Deja de retener a alguien: ya se puede ver lo que le ha pasado. Devuelve cuánta energía gana o pierde */
	reveal: (id: string) => number;
	face: (id: string, mood: Mood) => void;
}

/** Mueve un trozo de la página con `transform` */
export function elementTarget(el: HTMLElement): Target {
	let isMoved = false;
	return {
		set({ x, y, r, sx, sy }) {
			isMoved = true;
			el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
		},
		clear() {
			if (isMoved) el.style.transform = "";
			isMoved = false;
		},
	};
}

export const disc = (kind: "ring" | "blob" | "speck", color: string) => `<div class="${styles[kind]}" style="--color:${color}"></div>`;

interface SparkOptions {
	/** Hasta dónde llegan */
	reach?: number;
	ms?: number;
	/** Lo que caen al final */
	fall?: number;
	from?: number;
	to?: number;
	spin?: number;
}

export function sparks(line: Timeline, u: number, at: number, p: Point, count: number, html: string, width: number, { reach = 80, ms = 480, fall = 0, from = 0, to = 360, spin = 200 }: SparkOptions = {}) {
	for (let i = 0; i < count; i++) {
		const a = ((from + ((to - from) * (i + 0.5)) / count + (rnd(i, at + 1) - 0.5) * 22) * Math.PI) / 180;
		const far = reach * u * (0.7 + rnd(i, at + 2) * 0.5), x = p.x + Math.cos(a) * far, y = p.y + Math.sin(a) * far;
		line.fly(html, width * u, at, ms * (0.8 + rnd(i, at + 3) * 0.4), [
			{ ...p, s: 0.3 },
			{ x, y, s: 1, r: spin * 0.6, t: 0.5 },
			{ x: x + Math.cos(a) * far * 0.2, y: y + fall * u, s: 0.7, r: spin, o: 0 },
		]);
	}
}

export const ring = (line: Timeline, u: number, at: number, p: Point, width: number, color: string, ms = 380) =>
	line.fly(disc("ring", color), width * u, at, ms, [{ ...p, s: 0.1 }, { ...p, s: 1, o: 0 }]);

/** Tiembla la mesa con todos sentados. La página no: dentro hay ventanas fijas que se descolocarían */
export function shake(line: Timeline, at: number, force = 6, ms = 260) {
	const office = document.getElementById("contenido");
	if (!office) return;
	const frames: Frame[] = [[0, 0], [-1, 0.5], [1, -0.5], [-0.6, -0.33], [0.4, 0.25], [0, 0]].map(([x, y]) => ({ x: x * force, y: y * force }));
	for (const el of office.querySelectorAll<HTMLElement>("[data-shakes], li:has(> [data-lab-player])")) line.play(elementTarget(el), at, ms, frames, { ease: LINEAR });
}

export const nudge = (line: Timeline, actor: Actor, at: number, force = 5) =>
	line.play(elementTarget(actor.plateElement), at, 220, [{ y: 0 }, { y: force, r: 1.2 }, { y: -force / 2, r: -0.8 }, { y: 0 }]);

/** Enseña lo que le ha pasado: la ficha cambia, y al lado sube cuánto */
export function change(line: Timeline, { reveal }: SceneTools, actor: Actor, at: number) {
	const { u } = actor, x = actor.plate.x + actor.plate.width * 0.36, y = actor.edge;
	const number = line.fly(`<b class="${styles.number}" style="font-size:${46 * u}px"></b>`, 110 * u, at, 900, [
		{ x, y: y + 10 * u, s: 0.4 },
		{ x, y: y - 14 * u, s: 1.25, t: 0.2 },
		{ x, y: y - 20 * u, s: 1, t: 0.7 },
		{ x, y: y - 46 * u, s: 0.9, o: 0 },
	], { layer: 4 });
	line.cue(at, () => {
		const amount = reveal(actor.id), label = number.el.firstElementChild as HTMLElement;
		label.textContent = amount ? `${amount > 0 ? "+" : "−"}${Math.abs(amount)}` : "";
		label.style.color = amount > 0 ? FX.heal : FX.hurt;
	});
}

/** Lo que dura un golpe, hasta que vuelve a estar derecho */
export const HURT_MS = 760;

/**
 * `side` es hacia dónde viaja el golpe: la cabeza sale hacia ese lado y vuelve despacio, sin rebote al contrario.
 * 0 es que le cae de arriba.
 */
export function hurt(line: Timeline, tools: SceneTools, actor: Actor, at: number, side: number) {
	const { u, face } = actor;
	line.face(actor, at, "golpe");
	change(line, tools, actor, at);
	line.play(actor.flash, at, 65, [{}, {}]);
	sparks(line, u, at, { x: face.x + side * 24 * u, y: face.y }, 6, gearSvg("star"), 28, side ? { reach: 105, from: side > 0 ? -70 : 110, to: side > 0 ? 70 : 250 } : { reach: 95 });
	shake(line, at, 4 * u, 160);
	nudge(line, actor, at);
	const far: Frame = side ? { x: side * 32, y: 4, r: side * 25, sx: 0.92, sy: 1.04 } : { y: 20, sx: 1.12, sy: 0.82 };
	if (side) line.play(actor.head, at, HURT_MS, [{ r: 0 }, { r: side * 11, t: 0.14 }, { r: side * 8, t: 0.5 }, { r: 0 }], { ease: LINEAR });
	line.play(actor.body, at, HURT_MS, [{ e: OUT }, { ...far, t: 0.13 }, { ...far, x: (far.x ?? 0) * 1.08, r: (far.r ?? 0) * 1.04, t: 0.42, e: SOFT }, {}]);
}

/** Se agacha mientras el otro coge impulso: cuando sale lo que le lanzan ya no queda nadie ahí */
export const DUCK_MS = 370;
export function duck(line: Timeline, actor: Actor, at: number, back: number) {
	const down = actor.depth, peek = down * 0.44;
	line.play(actor.seat, at, DUCK_MS, [{ e: OUT }, { y: 9, sx: 1.06, sy: 0.92, t: 0.17, e: OUT }, { y: -30, sx: 0.93, sy: 1.1, t: 0.52, e: IN }, { y: down, sx: 1.04, sy: 0.94 }], { hold: true });
	line.face(actor, back, "picaro");
	// Se asoma a ver si ha pasado el peligro, y sale
	line.play(actor.seat, back, 560, [{ y: down }, { y: peek, t: 0.32 }, { y: peek, t: 0.6 }, { y: 0 }]);
}

/** El escudo sale de su hueco y se pone delante. Aguanta un golpe y se hace pedazos */
export function shield(line: Timeline, tools: SceneTools, actor: Actor, at: number, hitAt: number, side: number) {
	const { u, face } = actor;
	const picture = '<img src="/cards/shield.png" alt="">';
	const slot = actor.plateElement.closest("[data-lab-player]")?.querySelector('[data-perk="has_shield"]')?.getBoundingClientRect();
	const home = slot?.width ? { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 } : { x: actor.plate.x, y: actor.edge };
	const whole = line.sprite(picture, 120 * u, 2);
	line.play(whole, at, 200, [{ ...home, s: 0.25 }, { ...face, s: 1.15, t: 0.7 }, { ...face, s: 1 }], { hold: true });
	line.play(whole, hitAt, 150, [{ ...face, s: 1 }, { x: face.x + side * 12 * u, y: face.y, s: 0.92, r: side * 8, t: 0.4 }, { ...face, s: 1.05 }]);
	ring(line, u, hitAt, face, 210, FX.shield);
	shake(line, hitAt, 4 * u, 160);
	line.face(actor, hitAt, "alivio");
	line.cue(hitAt, () => tools.reveal(actor.id));
	["0 0 50% 45%", "50% 0 0 45%", "0 50% 45% 0", "45% 0 0 50%"].forEach((cut, i) => {
		const x = (i % 2 ? 1 : -1) * 70;
		line.fly(`<div style="clip-path:inset(${cut})">${picture}</div>`, 120 * u, hitAt + 150, 520, [{ ...face }, { x: face.x + x * u, y: face.y - 30 * u, r: x, t: 0.4 }, { x: face.x + x * 1.5 * u, y: face.y + 120 * u, r: x * 3, o: 0 }], { ease: LINEAR, layer: 2 });
	});
}

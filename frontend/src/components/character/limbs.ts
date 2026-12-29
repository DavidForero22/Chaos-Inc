// src/components/character/limbs.ts
// Un brazo del personaje que se dobla por el codo. Son los mismos trazos del dibujo, partidos en brazo y
// antebrazo: nacen en el hombro y conservan su tamaño, su manga y su mano.

import type { Arms, Side } from "./draw";

export interface Point {
	x: number;
	y: number;
}

const DEG = 180 / Math.PI;
const mirror = (p: Point, side: Side): Point => (side === "left" ? p : { x: 300 - p.x, y: p.y });

/** Dónde está cada articulación en reposo, en las medidas del personaje */
export const shoulderOf = (side: Side) => mirror({ x: 107, y: 283 }, side);
const elbowOf = (side: Side) => mirror({ x: 98.5, y: 315 }, side);
export const restHand = (side: Side) => mirror({ x: 96, y: 358 }, side);

const UPPER = Math.hypot(8.5, 32);
/** Del codo a la mano */
export const FOREARM = Math.hypot(2.5, 43);
const angle = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

export interface Limb {
	elbow: Point;
	hand: Point;
	/** Giros del brazo y del antebrazo respecto al reposo, en grados */
	upperTurn: number;
	foreTurn: number;
}

/** Lleva la mano hasta el punto; si no llega, la estira hacia él. El codo sale hacia fuera o hacia arriba */
export function reach(side: Side, target: Point, elbow: "out" | "up" = "out"): Limb {
	const from = shoulderOf(side);
	const aim = angle(from, target);
	const far = Math.min(UPPER + FOREARM - 0.2, Math.max(FOREARM - UPPER + 3, Math.hypot(target.x - from.x, target.y - from.y)));
	const open = Math.acos((UPPER ** 2 + far ** 2 - FOREARM ** 2) / (2 * UPPER * far));
	const options = [aim + open, aim - open].map((a) => ({ x: from.x + Math.cos(a) * UPPER, y: from.y + Math.sin(a) * UPPER }));
	const outward = side === "left" ? -1 : 1;
	const score = (p: Point) => (elbow === "up" ? -p.y : p.x * outward);
	const bent = score(options[0]) >= score(options[1]) ? options[0] : options[1];
	const hand = { x: from.x + Math.cos(aim) * far, y: from.y + Math.sin(aim) * far };
	return {
		elbow: bent,
		hand,
		upperTurn: (angle(from, bent) - angle(from, elbowOf(side))) * DEG,
		foreTurn: (angle(bent, hand) - restForearm(side)) * DEG,
	};
}

/* ───────────── Posturas ───────────── */

/** Dónde está la mano desde el hombro: `x` hacia fuera e `y` hacia abajo. `w` es el ángulo de lo que lleva */
export interface Posture {
	x: number;
	y: number;
	w?: number;
}
/** Hombro, codo y muñeca, en grados. Cero es hacia arriba y crece como las agujas del reloj; codo y muñeca, sobre lo anterior */
export type Joints = [shoulder: number, elbow: number, wrist: number];

/** El camino corto de un ángulo a otro */
export const turnTo = (from: number, to: number) => from + ((((to - from + 180) % 360) + 360) % 360) - 180;

/** El brazo colgando, justo como en el dibujo de reposo */
export function hanging(side: Side): Joints {
	const upper = angle(shoulderOf(side), elbowOf(side)) * DEG + 90;
	return [upper, turnTo(0, restForearm(side) * DEG + 90 - upper), 0];
}

/** El codo se calcula solo */
export function bend(side: Side, { x, y, w }: Posture): Joints {
	const l = side === "right" ? 1 : -1, X = x * l;
	const reached = Math.hypot(X, y) || 1, d = Math.min(UPPER + FOREARM - 0.5, Math.max(12, reached));
	const upper = Math.atan2(X, -y) + l * Math.acos((UPPER ** 2 + d ** 2 - FOREARM ** 2) / (2 * UPPER * d));
	const fore = Math.atan2((X * d) / reached - UPPER * Math.sin(upper), -((y * d) / reached + UPPER * Math.cos(upper)));
	return [upper * DEG, turnTo(0, (fore - upper) * DEG), w === undefined ? 0 : turnTo(0, w * l - fore * DEG)];
}

/** Dónde queda cada pieza con esos giros */
export function limbAt(side: Side, [shoulder, elbow]: Joints): Limb {
	const from = shoulderOf(side), upper = (shoulder - 90) / DEG, fore = (shoulder + elbow - 90) / DEG;
	const joint = { x: from.x + Math.cos(upper) * UPPER, y: from.y + Math.sin(upper) * UPPER };
	return {
		elbow: joint,
		hand: { x: joint.x + Math.cos(fore) * FOREARM, y: joint.y + Math.sin(fore) * FOREARM },
		upperTurn: (upper - angle(from, elbowOf(side))) * DEG,
		foreTurn: (fore - restForearm(side)) * DEG,
	};
}

/** Hacia dónde apunta el antebrazo en reposo */
export const restForearm = (side: Side) => angle(elbowOf(side), restHand(side));

let uid = 0;

// Los dos trozos acaban redondos en el codo; el borde de fuera lo pone el círculo de debajo
const upperClip = (side: Side) => (side === "left" ? "M60 200H150V300L107.500 315A9 9 0 0 1 89.500 315L60 300Z" : "M240 200H150V300L192.500 315A9 9 0 0 0 210.500 315L240 300Z");
const foreClip = (side: Side) =>
	side === "left" ? "M76 332V390H118V332L107.500 315A9 9 0 0 0 89.500 315Z" : "M224 332V390H182V332L192.500 315A9 9 0 0 1 210.500 315Z";

/** El antebrazo con la mano, suelto */
export function forearm(arms: Arms, side: Side): string {
	const id = `antebrazo${++uid}`;
	return `<defs><clipPath id="${id}"><path d="${foreClip(side)}"/></clipPath></defs><g clip-path="url(#${id})">${arms[side]}</g>`;
}

/** El brazo entero en piezas; `placeLimb` las coloca */
export function limbMarkup(arms: Arms, side: Side): string {
	const id = `brazo${++uid}`;
	return `<defs><clipPath id="${id}"><path d="${upperClip(side)}"/></clipPath></defs><circle data-joint r="11.200" fill="${arms.elbow}" stroke-width="4.4"/>`
		+ `<g data-upper><g clip-path="url(#${id})">${arms[side]}</g></g><g data-grip></g><g data-fore>${forearm(arms, side)}</g>`;
}

/** Atributos `transform` de cada pieza */
export function limbTransforms(side: Side, { elbow, upperTurn, foreTurn }: Limb) {
	const from = shoulderOf(side), rest = elbowOf(side);
	return {
		joint: `translate(${elbow.x.toFixed(2)} ${elbow.y.toFixed(2)})`,
		upper: `rotate(${upperTurn.toFixed(2)} ${from.x} ${from.y})`,
		fore: `translate(${(elbow.x - rest.x).toFixed(2)} ${(elbow.y - rest.y).toFixed(2)}) rotate(${foreTurn.toFixed(2)} ${rest.x} ${rest.y})`,
	};
}

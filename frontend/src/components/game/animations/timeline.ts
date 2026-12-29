// src/components/game/animations/timeline.ts
// Una línea de tiempo: cada movimiento se apunta con su instante y sus fotogramas clave, y `draw(t)` coloca
// todo como tiene que estar en ese milisegundo. Como solo depende del tiempo, se puede frenar, parar o medir.

import type { Actor } from "./actor";
import type { Mood } from "../../character/pieces";
import { bend, hanging, turnTo, type Joints, type Posture } from "../../character/limbs";
import type { Side } from "../../character/draw";
import styles from "./Stage.module.css";

/* ───────────── Curvas ───────────── */

type Ease = (x: number) => number;

/** Las mismas curvas que cubic-bezier() en CSS */
function curve(x1: number, y1: number, x2: number, y2: number): Ease {
	const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u ** 2 * (1 - u) + u ** 3;
	return (x) => {
		if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
		let low = 0, high = 1, u = x;
		for (let i = 0; i < 18; i++) {
			if (at(x1, x2, u) < x) low = u;
			else high = u;
			u = (low + high) / 2;
		}
		return at(y1, y2, u);
	};
}
/** Sale con fuerza y frena */
export const OUT = curve(0.2, 0.9, 0.3, 1);
/** Coge velocidad */
export const IN = curve(0.6, 0, 0.9, 0.4);
export const SOFT = curve(0.45, 0, 0.55, 1);
export const LINEAR: Ease = (x) => x;

/* ───────────── Fotogramas ───────────── */

export const STILL = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1, w: 0, h: 0, flip: 0 };
export type Values = typeof STILL;
export interface Frame extends Partial<Values> {
	/** Las dos escalas a la vez */
	s?: number;
	/** Cuándo, de 0 a 1. Sin él se reparten por igual */
	t?: number;
	/** Curva hasta el siguiente fotograma. Si alguno la lleva, los demás van a velocidad constante */
	e?: Ease;
}

export interface Target {
	set: (values: Values, t: number) => void;
	/** Cuando no lo mueve nadie */
	clear: () => void;
}

interface Track {
	at: number;
	ms: number;
	frames: (Values & { t: number; e: Ease })[];
	ease: Ease;
	isHeld: boolean;
}

interface PlayOptions {
	ease?: Ease;
	/** Se queda como acaba, hasta que otro movimiento lo cambie */
	hold?: boolean;
}

const NUMBERS = Object.keys(STILL) as (keyof Values)[];

function prepare(frames: Frame[]): Track["frames"] {
	const last = frames.length - 1;
	const times = frames.map(({ t }, i) => t ?? (i === 0 ? 0 : i === last ? 1 : NaN));
	for (let i = 1; i < last; i++) {
		if (!Number.isNaN(times[i])) continue;
		const next = times.findIndex((t, k) => k > i && !Number.isNaN(t));
		times[i] = times[i - 1] + (times[next] - times[i - 1]) / (next - i + 1);
	}
	return frames.map(({ s = 1, e = LINEAR, ...frame }, i) => ({ ...STILL, sx: s, sy: s, ...frame, t: times[i], e }));
}

function sample({ at, ms, frames, ease }: Track, now: number): Values {
	const p = ease(Math.min(1, Math.max(0, (now - at) / ms)));
	let i = 0;
	while (i < frames.length - 2 && p >= frames[i + 1].t) i++;
	const a = frames[i], b = frames[i + 1] ?? a;
	const k = b.t > a.t ? a.e((p - a.t) / (b.t - a.t)) : 1;
	const out = { ...STILL };
	for (const n of NUMBERS) out[n] = a[n] + (b[n] - a[n]) * k;
	return out;
}

/** De un punto a otro por el aire. `height` es lo que sube a mitad de camino */
export function arc(from: { x: number; y: number }, to: { x: number; y: number }, height: number, { r0 = 0, r1 = 0, s0 = 1, s1 = 1, fades = false } = {}): Frame[] {
	const steps = 12;
	return Array.from({ length: steps + 1 }, (_, i) => {
		const t = i / steps;
		return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - 4 * height * t * (1 - t), r: r0 + (r1 - r0) * t, s: s0 + (s1 - s0) * t, o: fades && i === steps ? 0 : 1 };
	});
}

/* ───────────── La línea de tiempo ───────────── */

export type Sprite = Target & { el: HTMLElement };

export interface Arm {
	/** Lleva la mano de donde esté a la última postura, pasando por las demás */
	to: (at: number, ms: number, postures: (Posture & Pick<Frame, "t" | "e">)[], ease?: Ease) => void;
	/** Deja de llevar lo que tenía en la mano */
	release: (at: number) => void;
	/** Vuelve a colgar y se cambia por el brazo del dibujo */
	drop: (at: number, ms?: number) => void;
}

interface ArmOptions {
	/** Lo que lleva, dibujado alrededor del (0, 0) de su mano */
	grip?: string;
	until?: number;
}

export function createTimeline(stage: HTMLElement, onFace: (id: string, mood: Mood) => void) {
	const tracks = new Map<Target, Track[]>();
	const cues: [number, () => void][] = [];

	function play(target: Target, at: number, ms: number, frames: Frame[], { ease, hold = false }: PlayOptions = {}) {
		const hasOwnCurves = frames.some((frame) => frame.e);
		const track: Track = { at, ms, frames: prepare(frames), ease: ease ?? (hasOwnCurves ? LINEAR : OUT), isHeld: hold };
		const list = tracks.get(target) ?? [];
		list.push(track);
		list.sort((a, b) => a.at - b.at);
		tracks.set(target, list);
	}

	function draw(t: number) {
		for (const [target, list] of tracks) {
			// Manda el último que haya empezado
			let track: Track | undefined;
			for (const one of list) if (t >= one.at) track = one;
			if (track && (track.isHeld || t < track.at + track.ms)) target.set(sample(track, t), t);
			else target.clear();
		}
	}

	/** Un objeto suelto sobre la mesa, colocado por su centro. No se ve hasta que algo lo mueve */
	function sprite(html: string, width: number, layer = 1): Sprite {
		const el = document.createElement("div");
		el.className = styles.sprite;
		el.style.width = `${width.toFixed(1)}px`;
		el.style.zIndex = String(layer);
		el.innerHTML = html;
		stage.append(el);
		let isShown = false;
		return {
			el,
			set({ x, y, r, sx, sy, o }) {
				if (!isShown) el.style.visibility = "visible";
				isShown = true;
				el.style.opacity = o.toFixed(3);
				el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
			},
			clear() {
				if (isShown) el.style.visibility = "hidden";
				isShown = false;
			},
		};
	}

	/** Un objeto que solo hace un movimiento y desaparece */
	function fly(html: string, width: number, at: number, ms: number, frames: Frame[], options?: PlayOptions & { layer?: number }) {
		const one = sprite(html, width, options?.layer);
		play(one, at, ms, frames, options);
		return one;
	}

	function arm(actor: Actor, side: Side, at: number, { grip = "" }: ArmOptions = {}): Arm {
		let last: Joints = hanging(side), hidden = Infinity, released = Infinity;
		const target: Target = {
			set: ({ x, y, r }, t) => (t < hidden ? actor.limb(side, [x, y, r], t < released ? grip : "") : actor.limb(side, null)),
			clear: () => actor.limb(side, null),
		};
		const move = (start: number, ms: number, joints: Joints[], frames: Pick<Frame, "t" | "e">[], ease?: Ease) => {
			const path = [last];
			for (const next of joints) path.push(next.map((angle, i) => turnTo(path[path.length - 1][i], angle)) as Joints);
			last = path[path.length - 1];
			play(target, start, ms, path.map(([x, y, r], i) => ({ x, y, r, ...(i ? { t: frames[i - 1].t, e: frames[i - 1].e } : {}) })), { ease, hold: true });
		};
		move(at, 1, [last], [{}]);
		return {
			to: (start, ms, postures, ease) => move(start, ms, postures.map((posture) => bend(side, posture)), postures, ease),
			release: (when) => void (released = when),
			drop(start, ms = 210) {
				move(start, ms, [hanging(side)], [{}], SOFT);
				hidden = start + ms;
			},
		};
	}

	return {
		play,
		draw,
		sprite,
		fly,
		arm,
		cues,
		cue: (at: number, act: () => void) => void cues.push([at, act]),
		face: (actor: Actor, at: number, mood: Mood) => void cues.push([at, () => onFace(actor.id, mood)]),
		/** Coloca todo como estará en ese momento y mide */
		measure<T>(t: number, read: () => T): T {
			draw(t);
			return read();
		},
	};
}

export type Timeline = ReturnType<typeof createTimeline>;

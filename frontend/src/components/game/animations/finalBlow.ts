// src/components/game/animations/finalBlow.ts
// El golpe que cierra la partida. Primero en la mesa, a cámara lenta; después, tres viñetas; y al final quien
// lo recibe sale despedido y rompe la pantalla. La mesa la mueve la cámara y lo demás va en `page` (FinalBlow.tsx).

import { t as text } from "../../../i18n";
import { rnd } from "../../../intro/stage";
import { playSound, type SoundId } from "../../../utils/sounds";
import { drawCharacter, eyeLine } from "../../character/draw";
import { FX, gearSvg, type Gear } from "../../character/gear";
import type { Point } from "../../character/limbs";
import { INK } from "../../character/paint";
import { toLook, type CharacterLook, type Mood } from "../../character/pieces";
import type { Actor } from "./actor";
import { elementTarget, shake, sparks, type SceneTools } from "./effects";
import { holdLauncher, inHand, lower, raise, type Scene, type Weapon } from "./scenes";
import { arc, createTimeline, IN, LINEAR, OUT, SOFT, type Frame, type Target, type Timeline } from "./timeline";
import styles from "./FinalBlow.module.css";

const figure = (look: CharacterLook | null, mood: Mood, viewBox: string) =>
	`<svg viewBox="${viewBox}" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round" fill="none">${drawCharacter({ ...toLook(look), mood })}</svg>`;

function add(parent: Element, className: string, html = "", css = "") {
	const el = document.createElement("div");
	el.className = className;
	el.style.cssText = css;
	el.innerHTML = html;
	parent.append(el);
	return el;
}

/** Solo cambia cuánto se ve */
const fader = (el: HTMLElement): Target => ({ set: ({ o }) => void (el.style.opacity = o.toFixed(3)), clear: () => void (el.style.opacity = "0") });
const flashes = (line: Timeline, page: HTMLElement) => (at: number, ms: number) => line.play(fader(add(page, styles.flash)), at, ms, [{ o: 1 }, { o: 0 }]);

/* ───────────── Las tres viñetas ─────────────
   La primera ocupa toda la pantalla y las otras dos entran por encima, cada una con su forma ya encajada: nunca
   queda un hueco. Si el golpe viene de la derecha, la página se refleja. Todo va de 0 a 1 sobre la pantalla. */

type Pair = [number, number];
interface Layout {
	centers: Pair[];
	/** Donde se ve la segunda mientras está sola */
	alone: Pair;
	shapes: Pair[][];
	/** Tamaño de cada dibujo, sobre el alto */
	sizes: number[];
	/** Por dónde entran la segunda y la tercera */
	from: Pair[];
	/** Cuánto se acerca cada una hasta que llega la siguiente */
	zoom: Pair;
}

const WIDE: Layout = {
	centers: [[0.275, 0.52], [0.735, 0.25], [0.71, 0.77]],
	alone: [0.73, 0.5],
	shapes: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0.52, 0], [1, 0], [1, 1], [0.42, 1]], [[0.4742, 0.458], [1, 0.528], [1, 1], [0.42, 1]]],
	sizes: [0.86, 0.38, 0.6],
	from: [[0, -1.05], [1.05, 0]],
	zoom: [1.12, 1.3],
};
const TALL: Layout = {
	centers: [[0.5, 0.2], [0.5, 0.53], [0.5, 0.86]],
	alone: [0.5, 0.69],
	shapes: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 0.41], [1, 0.35], [1, 1], [0, 1]], [[0, 0.655], [1, 0.695], [1, 1], [0, 1]]],
	sizes: [0.56, 0.33, 0.44],
	from: [[1.05, 0], [-1.05, 0]],
	zoom: [1.35, 1.2],
};
const PANEL_COLORS = ["yellow", "blue", "green"] as const;

/** Un trozo de viñeta: `x`, `y` y `width` van en píxeles desde su centro */
const piece = (html: string, width: number, x: number, y: number, name = "") => `<div class="${styles.piece}" data-piece="${name}" style="width:${width}px;left:${x}px;top:${y}px">${html}</div>`;
const splash = `<svg viewBox="0 0 200 170" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="M96 22q12-22 22 0 6 16 22 6 24-14 26 8 0 14 16 18 22 8 4 24-14 8 0 22 14 20-10 22-18 0-18 16-2 22-24 14-12-6-20 6-14 18-28 2-8-12-24-4-22 12-28-8-2-14-20-14-24-4-8-24 10-10-4-20-18-16 6-24 18-4 18-18 0-22 24-18 16 4 22-8z" fill="${FX.mash}"/><path d="M66 56q10-12 26-10M126 112q14-2 18-14" stroke="${FX.paper}" stroke-width="7"/></svg>`;
const halfPotato = (cut: string) => `<div style="clip-path:polygon(${cut})">${gearSvg("potato")}</div>`;

type Move = (name: string, at: number, ms: number, frames: (index: number) => Frame[]) => void;
interface Strike {
	/** Lo que se dibuja en cada viñeta. `q` es el tamaño del dibujo y `l`, hacia dónde va el golpe */
	hit: (head: string, l: number, q: number) => string;
	bounce: (l: number, q: number) => string;
	dazed: (l: number, q: number) => string;
	sound: SoundId;
	/** Y cómo se mueve */
	onHit: (move: Move, at: number, l: number, q: number) => void;
	onBounce: (move: Move, at: number, l: number, q: number) => void;
}

const flipped = (l: number, html: string) => `<div style="transform:scaleX(${l})">${html}</div>`;
/** Trozos que salen hacia fuera, cada uno por su lado */
const scatter = (step: number, first: number, q: number, near: Pair, far: Pair, turn: number, when: number) => (i: number): Frame[] => {
	const a = i * step + first;
	return [{ s: 0.4 }, { x: Math.cos(a) * q * near[0], y: Math.sin(a) * q * near[1], r: i * turn, t: when }, { x: Math.cos(a) * q * far[0], y: Math.sin(a) * q * far[1], r: i * turn * 1.18 }];
};

const STRIKES: Record<Weapon, Strike> = {
	stapler: {
		sound: "bounce",
		hit: (head, l, q) => head + piece(flipped(l, gearSvg("stapler")), q * 0.46, -l * q * 0.32, q * 0.02, "thing"),
		bounce: (l, q) => Array.from({ length: 7 }, () => piece(gearSvg("staple"), q * 0.2, 0, 0, "bit")).join("") + piece(flipped(l, gearSvg("stapler")), q, 0, 0, "thing"),
		dazed: () => "",
		onHit(move, at, l, q) {
			move("thing", at, 900, () => [{ x: -l * q * 0.7, y: -q * 0.1, r: -l * 40 }, { r: l * 12, t: 0.08 }, { x: l * q * 0.012, r: l * 17 }]);
			move("head", at, 900, () => [{}, { t: 0.07 }, { x: l * q * 0.05, r: l * 15, sx: 0.88, sy: 1.06, t: 0.13 }, { x: l * q * 0.06, r: l * 17, sx: 0.9, sy: 1.05 }]);
		},
		onBounce(move, at, l, q) {
			move("thing", at, 1000, () => [{ x: l * q * 0.45, y: q * 0.22, s: 0.55 }, { y: -q * 0.02, r: -l * 330, t: 0.45 }, { x: -l * q * 0.06, y: -q * 0.04, r: -l * 372, s: 1.06 }]);
			move("bit", at, 1000, scatter(0.9, 0.4, q, [0.85, 0.4], [0.98, 0.46], 130, 0.4));
		},
	},
	potato: {
		sound: "splat",
		hit: (head, l, q) => head + piece(splash, q * 0.52, -l * q * 0.17, q * 0.04, "splash") + piece(gearSvg("potato"), q * 0.32, -l * q * 0.2, q * 0.04, "thing"),
		bounce: (_, q) => piece(splash, q * 1.35, 0, 0, "splash") + Array.from({ length: 9 }, (_, i) => piece(`<div class="${styles.mash}"></div>`, q * (0.08 + (i % 3) * 0.035), 0, 0, "bit")).join("")
			+ piece(halfPotato("0 0,52% 0,40% 34%,56% 62%,44% 100%,0 100%"), q * 0.72, 0, 0, "left") + piece(halfPotato("52% 0,100% 0,100% 100%,44% 100%,56% 62%,40% 34%"), q * 0.72, 0, 0, "right"),
		dazed: (l, q) => piece(splash, q * 0.36, -l * q * 0.1, -q * 0.2, "on") + piece(splash, q * 0.17, l * q * 0.15, q * 0.09, "on"),
		onHit(move, at, l, q) {
			move("thing", at, 900, () => [{ x: -l * q * 0.75, r: -l * 200 }, { t: 0.08 }, { x: l * q * 0.03, sx: 0.66, sy: 1.3, t: 0.15 }, { x: l * q * 0.03, sx: 0.6, sy: 1.36 }]);
			move("splash", at, 900, () => [{ s: 0 }, { s: 0, t: 0.08 }, { s: 1.1, t: 0.16 }, { s: 1.2, r: 5 }]);
			move("head", at, 900, () => [{}, { t: 0.07 }, { x: l * q * 0.05, r: l * 16, sx: 0.86, sy: 1.07, t: 0.13 }, { x: l * q * 0.06, r: l * 18, sx: 0.89, sy: 1.05 }]);
		},
		onBounce(move, at, _, q) {
			move("splash", at, 1000, () => [{ s: 0.2 }, { t: 0.2 }, { s: 1.08, r: 3 }]);
			for (const [name, k] of [["left", -1], ["right", 1]] as const) move(name, at, 1000, () => [{ s: 0.8 }, { x: k * q * 0.32, y: -q * 0.05, r: k * 24, t: 0.25 }, { x: k * q * 0.4, y: -q * 0.03, r: k * 36 }]);
			move("bit", at, 1000, scatter(0.698, 0.3, q, [1, 0.44], [1.12, 0.5], 0, 0.35));
		},
	},
	folder: {
		sound: "paperwork",
		hit: (head, _, q) => head + piece(gearSvg("folder"), q * 0.52, 0, -q * 0.3, "second") + piece(gearSvg("folder"), q * 0.6, 0, -q * 0.24, "thing"),
		bounce: (_, q) => Array.from({ length: 9 }, () => piece(gearSvg("sheet"), q * 0.3, 0, 0, "bit")).join("") + piece(gearSvg("folder"), q * 0.8, 0, 0, "thing")
			+ piece(`<div class="${styles.stamp}" style="font-size:${q * 0.22}px">${text("game:finalBlow.sanction")}</div>`, q * 1.05, 0, q * 0.06, "stamp"),
		dazed: (l, q) => piece(gearSvg("sheet"), q * 0.22, l * q * 0.03, -q * 0.27, "on"),
		onHit(move, at, _, q) {
			move("thing", at, 900, () => [{ y: -q * 0.9, r: -10 }, { r: 4, t: 0.08 }, { y: q * 0.03, r: 5, sy: 0.92 }]);
			move("second", at, 900, () => [{ y: -q * 1.2, r: 14 }, { y: -q * 1.2, r: 14, t: 0.1 }, { y: -q * 0.08, r: -9, t: 0.19 }, { y: -q * 0.06, r: -8 }]);
			move("head", at, 900, () => [{}, { t: 0.07 }, { y: q * 0.07, sx: 1.16, sy: 0.78, t: 0.13 }, { y: q * 0.06, sx: 1.13, sy: 0.82, t: 0.19 }, { y: q * 0.08, sx: 1.18, sy: 0.77, t: 0.25 }, { y: q * 0.07, sx: 1.15, sy: 0.8 }]);
		},
		onBounce(move, at, _, q) {
			move("thing", at, 1000, () => [{ s: 0.6, r: -20 }, { r: 7, t: 0.25 }, { s: 1.04, r: 10 }]);
			move("stamp", at, 1000, () => [{ s: 3, o: 0, r: -22 }, { s: 3, o: 0, r: -22, t: 0.2 }, { s: 0.94, r: -8, t: 0.3 }, { r: -8 }]);
			move("bit", at, 1000, scatter(0.698, 0.2, q, [0.98, 0.46], [1.1, 0.5], 70, 0.4));
		},
	},
};

/** Mueve una pieza, que ya va centrada con `translate`, y también la apaga */
function pieceTarget(el: HTMLElement): Target {
	const move = elementTarget(el);
	return {
		set(values, t) {
			move.set(values, t);
			el.style.opacity = values.o.toFixed(3);
		},
		clear: move.clear,
	};
}

/** Lo que dura cada viñeta hasta que entra la siguiente */
const PANELS = { impact: 66, second: 456, third: 896, end: 1606 };

function comic(line: Timeline, page: HTMLElement, at: number, look: CharacterLook | null, weapon: Weapon, l: number) {
	const W = page.clientWidth, H = page.clientHeight, isWide = W > H, layout = isWide ? WIDE : TALL, strike = STRIKES[weapon];
	const unit = Math.min(H, W / (isWide ? 1.5 : 0.84)), jolt = unit * 0.0013;
	const mirror = ([x, y]: Pair): Pair => [l > 0 ? x : 1 - x, y];
	const centers = layout.centers.map(mirror), alone = mirror(layout.alone), sizes = layout.sizes.map((size) => size * unit);
	const book = add(page, styles.book), flash = flashes(line, page);
	line.play({ set: () => void (book.style.visibility = "visible"), clear: () => void (book.style.visibility = "hidden") }, at, PANELS.end, [{}, {}]);

	const head = (mood: Mood, q: number) => piece(figure(look, mood, "-16 20 332 372"), q, 0, q * 0.093, "head");
	const panels = [strike.hit(head("golpe", sizes[0]), l, sizes[0]), strike.bounce(l, sizes[1]), head("atontado", sizes[2]) + strike.dazed(l, sizes[2]) + Array.from({ length: 5 }, () => piece(gearSvg("star"), sizes[2] * 0.15, 0, -sizes[2] * 0.2, "star")).join("")].map((html, i) => {
		const shape = layout.shapes[i].map(mirror), [x, y] = centers[i];
		const el = add(book, styles.panel, `<div class="${styles.center}" style="left:${x * W}px;top:${y * H}px"><div class="${styles.rays}"></div><div class="${styles.center}" data-shaken>${html}</div></div>`
			+ `<svg class="${styles.frame}" viewBox="0 0 ${W} ${H}" fill="none" stroke="${INK}" stroke-width="${isWide ? 18 : 12}"><polygon points="${shape.map(([a, b]) => `${a * W},${b * H}`).join(" ")}"/></svg>`,
			`clip-path:polygon(${shape.map(([a, b]) => `${a * 100}% ${b * 100}%`).join()});--x:${x * 100}%;--y:${y * 100}%`);
		el.dataset.tone = PANEL_COLORS[i];
		const move: Move = (name, start, ms, frames) =>
			el.querySelectorAll<HTMLElement>(`[data-piece="${name}"]`).forEach((one, k) => {
				const list = frames(k);
				line.play(pieceTarget(one), start, ms, list, { hold: true, ease: list.length > 9 ? LINEAR : undefined });
			});
		return { el, move, center: elementTarget(el.firstElementChild as HTMLElement), shaken: elementTarget(el.querySelector<HTMLElement>("[data-shaken]")!) };
	});
	const settle = (i: number, start: number, ms: number, [x, y]: Pair, zoom: number) => {
		const from = { x: (x - centers[i][0]) * W, y: (y - centers[i][1]) * H, s: zoom };
		line.play(panels[i].center, at, 1, [from, from], { hold: true });
		line.play(panels[i].center, start, ms, [from, {}], { ease: SOFT, hold: true });
	};
	const enter = (i: number, start: number) => {
		const from = { x: layout.from[i - 1][0] * l * W, y: layout.from[i - 1][1] * H }, target = elementTarget(panels[i].el);
		line.play(target, at, 1, [from, from], { hold: true });
		line.play(target, start, 110, [from, {}], { ease: IN, hold: true });
	};
	const rattle = (i: number, start: number, force = 1) =>
		line.play(panels[i].shaken, start, 220, [1, -1, 0.7, -0.7, 0.3, 0].map((k) => ({ x: k * 12 * force * jolt, y: -k * 8 * force * jolt })), { ease: LINEAR });

	// 1. El golpe, a toda pantalla, y luego se aparta a su sitio
	const second = at + PANELS.second, third = at + PANELS.third;
	strike.onHit(panels[0].move, at, l, sizes[0]);
	line.cue(at + PANELS.impact, () => void playSound("boom"));
	flash(at + PANELS.impact, 140);
	rattle(0, at + PANELS.impact, 1.4);
	settle(0, second, 190, [0.5, 0.5], layout.zoom[0]);
	// 2. Rebota: ocupa todo el lado libre hasta que llega la tercera
	enter(1, second);
	strike.onBounce(panels[1].move, second, l, sizes[1]);
	line.cue(second + 110, () => void playSound(strike.sound));
	rattle(1, second + 110);
	settle(1, third, 150, alone, layout.zoom[1]);
	// 3. Atontado, con las estrellas dándole vueltas
	const q = sizes[2], sway: Frame[] = [{ r: -9 }, { r: 8, t: 0.35 }, { r: -6, t: 0.7 }, { r: 4 }];
	enter(2, third);
	panels[2].move("head", third, 900, () => sway.map((frame, i) => ({ ...frame, e: i < 3 ? SOFT : undefined })));
	panels[2].move("on", third, 900, () => sway.map((frame, i) => ({ ...frame, x: [-0.03, 0.03, -0.02, 0][i] * q, e: i < 3 ? SOFT : undefined })));
	panels[2].move("star", third, 900, (i) => Array.from({ length: 17 }, (_, k) => {
		const a = (k / 16) * 6.6 + i * 1.257;
		return { x: Math.cos(a) * q * 0.42, y: Math.sin(a) * q * 0.07, s: 0.85 + Math.sin(a) * 0.35 };
	}));
	line.cue(third + 110, () => void playSound("birds"));
	rattle(2, third + 110);
	flash(at + PANELS.end, 240);
	return at + PANELS.end;
}

/* ───────────── El cristal ───────────── */

/** Las grietas salen de `p` y crecen; a los `fallAt` milisegundos, los trozos se desprenden */
function glass(page: HTMLElement, p: Point, u: number, startAt: number, fallAt: number): Target {
	const W = page.clientWidth, H = page.clientHeight, R = Math.hypot(W, H), count = 17, rings = [0.018, 0.05, 0.11, 0.2, 0.34, 0.56, 1.05].map((x) => x * R);
	const canvas = document.createElement("canvas"), sharp = Math.min(2, window.devicePixelRatio);
	canvas.width = W * sharp;
	canvas.height = H * sharp;
	canvas.className = styles.glass;
	page.append(canvas);
	const g = canvas.getContext("2d")!;
	let seed = 0;
	const off = () => rnd(seed++, 3) - 0.5;
	const angles = Array.from({ length: count }, (_, i) => ((i + off() * 0.62) / count) * 6.283);
	const web = angles.map((a) => {
		let bent = 0;
		return rings.map((r): Pair => {
			bent += off() * 0.09;
			const far = r * (1 + off() * 0.42);
			return [p.x + Math.cos(a + bent) * far, p.y + Math.sin(a + bent) * far];
		});
	});
	const shards: { shape: Pair[]; ring: number; x: number; y: number; shine: number; vx: number; vy: number; spin: number; wait: number }[] = [];
	const cut = (shape: Pair[], ring: number) => {
		const x = shape.reduce((sum, q) => sum + q[0], 0) / shape.length, y = shape.reduce((sum, q) => sum + q[1], 0) / shape.length;
		shards.push({ shape, ring, x, y, shine: (off() + 0.5) ** 2.2, vx: (x - p.x) * (0.85 + off() * 0.7), vy: (y - p.y) * 0.35 - (off() + 0.5) * 160 * u, spin: off() * 5, wait: ring * 26 + (off() + 0.5) * 90 });
	};
	for (let i = 0; i < count; i++) {
		const a = web[i], b = web[(i + 1) % count];
		cut([[p.x, p.y], a[0], b[0]], 0);
		for (let j = 0; j < rings.length - 1; j++) {
			if (j > 1 && j < 5 && off() < -0.05) {
				const isLow = off() < 0;
				cut(isLow ? [a[j], a[j + 1], b[j + 1]] : [a[j], a[j + 1], b[j]], j + 1);
				cut(isLow ? [a[j], b[j + 1], b[j]] : [b[j], a[j + 1], b[j + 1]], j + 1);
			} else cut([a[j], a[j + 1], b[j + 1], b[j]], j + 1);
		}
	}
	const air = "255, 255, 255", dark = "12, 24, 30", pane = "226, 241, 246", back = "176, 205, 214";
	const wipe = () => {
		g.setTransform(sharp, 0, 0, sharp, 0, 0);
		g.clearRect(0, 0, W, H);
	};
	return {
		clear: wipe,
		set(_, now) {
			wipe();
			const t = now - startAt, falling = now - fallAt, isWhole = falling < 0;
			g.lineJoin = "round";
			for (const one of shards) {
				if (t < one.ring * 15) continue;
				const s = isWhole ? 0 : Math.max(0, falling - one.wait) / 1000, alpha = 1 - Math.max(0, s - 0.3) * 2;
				if (alpha <= 0) continue;
				g.save();
				g.globalAlpha = alpha;
				if (s) {
					g.translate(one.x + one.vx * s, one.y + one.vy * s + 1500 * u * s * s);
					g.rotate(one.spin * s);
					g.scale(1, Math.cos(s * 5) * 0.4 + 0.6);
					g.translate(-one.x, -one.y);
				}
				g.beginPath();
				one.shape.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
				g.closePath();
				g.fillStyle = `rgba(${isWhole ? pane : back}, ${isWhole ? 0.03 + one.shine * 0.3 : 0.24 + one.shine * 0.4})`;
				g.fill();
				const width = Math.max(0.7, 2.7 - one.ring * 0.34) * (W > 600 ? 1.25 : 0.8);
				g.save();
				g.translate(1.6, 2.2);
				g.strokeStyle = `rgba(${dark}, 0.6)`;
				g.lineWidth = width * 1.5;
				g.stroke();
				g.restore();
				g.strokeStyle = `rgba(${air}, ${0.62 + one.shine * 0.38})`;
				g.lineWidth = width;
				g.stroke();
				g.restore();
			}
			if (!isWhole) return;
			const glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 0.075);
			glow.addColorStop(0, `rgba(${air}, 0.85)`);
			glow.addColorStop(1, `rgba(${air}, 0)`);
			g.fillStyle = glow;
			g.beginPath();
			g.arc(p.x, p.y, R * 0.075, 0, 7);
			g.fill();
		},
	};
}

/* ───────────── De principio a fin ───────────── */

export interface FinalBlowParts {
	/** La capa de encima de la mesa: viñetas, cristal y barras */
	page: HTMLElement;
	/** La mesa entera, que es lo que se acerca y se aleja */
	office: HTMLElement;
	source: string;
	target: string;
	targetLook: CharacterLook | null;
	weapon: Weapon;
	others: string[];
}

/** Lo que tarda en cruzar la mesa, a cámara lenta */
const FLIGHT = 1020;

/** Quien lanza coge impulso. Devuelve cuándo suelta, desde dónde, y cómo recoger */
function windUp(line: Timeline, from: Actor, weapon: Weapon, l: number) {
	const side = l > 0 ? "right" : "left";
	if (weapon === "potato") {
		const at = 800, gun = holdLauncher(line, from, l, at + FLIGHT);
		line.face(from, at - 120, "grito");
		line.cue(at, () => void playSound("cannon"));
		return { at, p: gun.fire(at) };
	}
	raise(line, from, 0);
	if (weapon === "folder") {
		const at = 800, arm = line.arm(from, "right", 0, { grip: inHand("sheet", 44, 1, 0, -18).markup });
		arm.to(200, 180, [{ x: 38, y: -12, w: -20 }]);
		line.face(from, 380, "grito");
		arm.to(380, 420, [{ x: 34, y: -62, w: 14, t: 0.4 }, { x: 24, y: -58, w: -14, t: 0.7 }, { x: 34, y: -62, w: 12 }], SOFT);
		arm.drop(at + FLIGHT);
		lower(line, from, at + FLIGHT);
		return { at, p: null };
	}
	const at = 780, held = inHand("stapler", 88, l, 0, -10), arm = line.arm(from, side, 0, { grip: held.markup });
	arm.to(200, 180, [{ x: 44, y: -6, w: 0 }]);
	arm.to(380, 240, [{ x: 50, y: -43, w: -32 }], SOFT);
	line.face(from, 620, "grito");
	line.play(from.body, 380, 240, [{}, { r: -l * 10, x: -l * 8 }], { ease: SOFT, hold: true });
	line.play(from.body, 700, 520, [{ r: -l * 10, x: -l * 8, e: OUT }, { r: l * 11, x: l * 12, t: 0.26 }, { r: l * 11, x: l * 12, t: 0.5, e: SOFT }, {}]);
	arm.to(700, 280, [{ x: 60, y: -40, w: 52, t: 0.36, e: OUT }, { x: 58, y: 22, w: 100 }], LINEAR);
	const p = line.measure(at, () => from.gripToScreen(side, held.center));
	arm.release(at);
	arm.drop(at + FLIGHT);
	lower(line, from, at + FLIGHT);
	return { at, p };
}

export function finalBlowScene(tools: SceneTools, { page, office, source, target, targetLook, weapon, others }: FinalBlowParts): Scene {
	const line = createTimeline(tools.stage, tools.face), from = tools.actor(source), to = tools.actor(target);
	// Sin alguno de los dos en la mesa, solo las viñetas
	if (!from || !to || from === to) return { length: comic(line, page, 0, targetLook, weapon, 1) + 200, draw: line.draw, cues: line.cues };

	const box = office.getBoundingClientRect(), W = page.clientWidth, H = page.clientHeight, { u } = from, l = to.plate.x < from.plate.x ? -1 : 1;
	const camera = { set: ({ x, y, sx }: { x: number; y: number; sx: number }) => void (office.style.transform = `translate(${x}px, ${y}px) scale(${sx})`), clear: () => void (office.style.transform = "") };
	const focus = (p: Point, s = 2.1): Frame => ({ x: Math.min(0, Math.max(box.width * (1 - s), box.width / 2 - (p.x - box.left) * s)), y: Math.min(0, Math.max(box.height * (1 - s), box.height / 2 - p.y * s)), s });
	const dim = fader(add(page, styles.dim)), flash = flashes(line, page);
	for (const actor of [from, to]) if (actor.isMe) line.play(actor.seat, 0, 190, [{ y: actor.depth }, { y: -10, t: 0.75 }, { y: 0 }], { hold: true });

	// 1. En la mesa: la cámara se acerca a quien lanza y luego sigue al golpe
	const close = focus({ x: from.face.x, y: from.face.y - 20 * u });
	from.bringToFront();
	line.play(dim, 0, 200, [{ o: 0 }, { o: 0.3 }], { hold: true });
	line.play(camera, 190, 300, [{}, close], { ease: SOFT, hold: true });
	line.face(from, 0, "enfadado");
	for (const id of [target, ...others]) line.cue(0, () => tools.face(id, "susto"));
	line.cue(0, () => void playSound("heartbeat"));
	const { at, p } = windUp(line, from, weapon, l), falls = weapon === "folder";
	const goal = falls ? { x: to.plate.x, y: to.edge - 150 * u } : to.face;
	const start = p ?? { x: to.plate.x - l * 70 * u, y: goal.y - 420 * u };
	const gear: Gear = weapon, width = { stapler: 84, potato: 60, folder: 124 }[weapon] * u;
	const path = arc(start, goal, falls ? 0 : 50 * u, { r0: falls ? -30 : l * 40, r1: falls ? 6 : l * 480, s0: falls ? 0.8 : 0.7 }), pace = falls ? IN : LINEAR;
	line.fly(gearSvg(gear), width, at, FLIGHT, path, { ease: pace, layer: 3 });
	for (let i = 1; i < 12; i++) {
		// Deja una estela de sí misma
		const k = pace(i / 12) * 12, a = path[Math.floor(k)], b = path[Math.min(12, Math.floor(k) + 1)], part = k - Math.floor(k);
		const ghost = { x: a.x! + (b.x! - a.x!) * part, y: a.y! + (b.y! - a.y!) * part, r: a.r, s: a.s };
		line.fly(gearSvg(gear), width, at + (i * FLIGHT) / 12, 420, [{ ...ghost, o: 0.3 }, { ...ghost, o: 0 }], { layer: 2 });
	}
	line.play(camera, at, falls ? 420 : FLIGHT, [close, focus(to.face)], { ease: falls ? SOFT : LINEAR, hold: true });
	line.cue(at, () => void playSound("incoming"));
	for (const beat of [250, 700]) line.cue(at + beat, () => void playSound("heartbeat"));

	// Los ojos de quien lo ve venir
	const eyes = add(page, styles.eyes, figure(targetLook, "susto", `50 ${eyeLine(toLook(targetLook)) - 38} 200 76`));
	const strip: Target = { set: ({ x }) => void (eyes.style.transform = `translateX(${x}%)`), clear: () => void (eyes.style.transform = "translateX(120%)") };
	line.play(strip, at + 300, 170, [{ x: l * 110 }, { x: 0 }], { hold: true });
	line.play(strip, at + 780, 140, [{ x: 0 }, { x: -l * 110 }], { ease: IN });
	line.play(elementTarget(eyes.firstElementChild as unknown as HTMLElement), at + 300, 1500, [{ s: 1 }, { s: 1.14 }], { ease: LINEAR });

	// 2. Las viñetas
	const crash = comic(line, page, at + FLIGHT, targetLook, weapon, l);

	// 3. Sale despedido hacia la pantalla, se estampa contra el cristal y lo rompe
	line.play(camera, at + FLIGHT + 200, 1, [{}, {}], { hold: true });
	line.play(to.vanish, at + FLIGHT + 200, 1, [{}, {}], { hold: true });
	line.cue(at + FLIGHT + 200, () => tools.reveal(target));
	shake(line, crash, 12 * u, 420);
	for (const id of others) {
		const other = tools.actor(id);
		if (!other) continue;
		const away = other.plate.x < to.plate.x ? -1 : 1;
		line.play(other.body, crash, 520, [{}, { r: away * 13, x: away * 14, t: 0.25 }, {}]);
	}
	for (let i = 0; i < 12; i++) {
		const x = (window.innerWidth * (i + 0.5)) / 12, y = -50 - (i % 3) * 60;
		line.fly(gearSvg("sheet"), (26 + (i % 3) * 8) * u, crash, 1900 * (0.8 + (i % 4) * 0.12), [0, 1, 2, 3, 4].map((k) => ({ x: x + (k % 2 ? 34 : -34) * u, y: y + ((H * 0.8 + 90) * k) / 4, r: (k % 2 ? 40 : -40) + i * 30, o: k === 4 ? 0 : 1 })), { ease: LINEAR });
	}
	const seat = { x: to.plate.x, y: to.edge - 49 * u }, middle = { x: W / 2, y: H * 0.48 }, size = Math.min(H / 255, W / 190) / u;
	const hitAt = crash + 360, slideAt = hitAt + 300, breakAt = slideAt + 260;
	const pane = glass(page, { x: middle.x + 6, y: middle.y - H * 0.12 }, u, hitAt, breakAt);
	const body = add(page, styles.body, figure(targetLook, "atontado", "4 -22 292 430"), `width:${155 * u}px`);
	const flying: Target = {
		set({ x, y, r, sx, sy }) {
			body.style.visibility = "visible";
			body.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
		},
		clear: () => void (body.style.visibility = "hidden"),
	};
	const flat = { r: -l * 12, sx: size * 1.05, sy: size * 0.96 }, low = { x: middle.x, y: middle.y + 16 * u };
	line.play(flying, crash, 360, arc(seat, middle, 30 * u, { r1: -l * 372, s1: size }), { ease: IN });
	line.play(flying, hitAt, 130, [{ ...middle, r: -l * 12, sx: size * 1.18, sy: size * 0.84 }, { ...middle, ...flat }], { hold: true });
	line.play(flying, slideAt, 260, [{ ...middle, ...flat }, { ...low, ...flat, r: -l * 13 }], { ease: SOFT });
	line.play(flying, breakAt, 460, [{ ...low, r: -l * 13, s: size }, { x: middle.x, y: H * 1.9, r: -l * 22, s: size }], { ease: IN });
	line.play(pane, hitAt, breakAt - hitAt + 900, [{}, {}]);
	flash(hitAt, 110);
	shake(line, hitAt, 14 * u, 340);
	sparks(line, u, hitAt, middle, 8, gearSvg("star"), 40, { reach: 260 });
	line.cue(hitAt, () => void playSound("smack"));
	line.cue(slideAt, () => void playSound("crack"));
	line.cue(breakAt, () => void playSound("shatter"));
	line.play(dim, breakAt, 420, [{ o: 0.3 }, { o: 0.86 }], { hold: true });

	const end = breakAt + 900;
	for (const edge of ["up", "down"]) {
		const bar = add(page, styles.bar);
		bar.dataset.edge = edge;
		const target: Target = { set: ({ sy }) => void (bar.style.transform = `scaleY(${sy})`), clear: () => void (bar.style.transform = "scaleY(0)") };
		line.play(target, 0, 220, [{ sx: 1, sy: 0 }, {}], { hold: true });
		line.play(target, breakAt + 470, 220, [{}, { sx: 1, sy: 0 }]);
	}
	return { length: end, draw: line.draw, cues: line.cues, dispose: camera.clear };
}


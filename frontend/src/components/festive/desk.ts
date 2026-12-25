// src/components/festive/desk.ts
// Lo que se ve sobre la madera: luz, ramas tras la carpeta y restos caídos.

import type { Festivity } from "../../utils/festivities";
import { AUTUMN, LEAF_GREENS, clover, cloverLeaf, mapleLeaf, onDesk, pick, place, plumFlower, seeded, toImage } from "./shapes";

const isDark = (festivity: Festivity) => festivity === "halloween" || festivity === "christmas";

/** Tinte de toda la mesa y focos que se repiten hacia abajo en las páginas largas */
export const LIGHT: Record<Festivity, { tint: string; glow: string }> = {
	chinese: { tint: "#5a0a0040", glow: "radial-gradient(circle 620px at 4% 460px, #ff3b1f6b, transparent), radial-gradient(circle 620px at 97% 760px, #ff3b1f5c, transparent)" },
	patrick: { tint: "#0c3a0a38", glow: "radial-gradient(circle 640px at 5% 520px, #6fce4a5c, transparent), radial-gradient(circle 640px at 96% 900px, #6fce4a5c, transparent)" },
	easter: { tint: "#efe9f52e", glow: "" },
	halloween: { tint: "#150a2caa", glow: "radial-gradient(circle 460px at 5% 960px, #ff8a1e73, transparent), radial-gradient(circle 440px at 96% 1120px, #ff8a1e5c, transparent)" },
	christmas: { tint: "#0b1f4594", glow: "radial-gradient(circle 460px at 5% 470px, #ffcf6b66, transparent), radial-gradient(circle 460px at 96% 700px, #ffcf6b57, transparent)" },
};

/* --- RAMAS --- */

/** Curva cuadrática: inicio, control y fin */
type Curve = [number, number, number, number, number, number];
const toPath = ([x0, y0, cx, cy, x1, y1]: Curve) => `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
const pointAt = ([x0, y0, cx, cy, x1, y1]: Curve, t: number) => [
	(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1,
	(1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1,
];
const angleAt = ([x0, y0, cx, cy, x1, y1]: Curve, t: number) => Math.atan2((1 - t) * (cy - y0) + t * (y1 - cy), (1 - t) * (cx - x0) + t * (x1 - cx));
const DEG = 180 / Math.PI;

/** Ramitas que salen a los lados de la rama principal */
function twigs(main: Curve, length: number, random: () => number): Curve[] {
	return Array.from({ length: 5 }, (_, i) => {
		const t = 0.19 + i * 0.16;
		const [x, y] = pointAt(main, t);
		const angle = angleAt(main, t) + (i % 2 ? 1 : -1) * (0.55 + random() * 0.28);
		const size = length * (0.43 - i * 0.05);
		return [x, y, x + Math.cos(angle) * size * 0.5, y + Math.sin(angle) * size * 0.5 - 4, x + Math.cos(angle * 0.85) * size, y + Math.sin(angle * 0.85) * size];
	});
}

function firBranch(main: Curve, length: number, random: () => number) {
	const needles = ["", "", ""];
	const side = twigs(main, length, random);
	for (const curve of [main, ...side]) {
		const count = Math.round(Math.hypot(curve[4] - curve[0], curve[5] - curve[1]) / 2.1);
		for (let i = 2; i < count; i++) {
			const t = i / count;
			const [x, y] = pointAt(curve, t);
			for (const way of [-1, 1]) {
				const angle = angleAt(curve, t) + way * (0.55 + random() * 0.4);
				const size = (15 + random() * 9) * (1 - t * 0.45);
				needles[Math.floor(random() * 3)] += `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(angle) * size).toFixed(1)} ${(Math.sin(angle) * size).toFixed(1)}`;
			}
		}
	}
	const [bx, by] = pointAt(main, 0.3);
	const berries = [[0, 0], [9, 5], [2, 10]].map(([x, y]) => place(bx + x, by + y, 1, 0, '<circle r="5" fill="#a32a22" stroke="#4f100c" stroke-width=".8"/><circle cx="-1.5" cy="-1.5" r="1.3" fill="#f0a59a"/>'));
	return (
		`<path d="${[main, ...side].map(toPath).join("")}" fill="none" stroke="#4a3320" stroke-width="3"/>` +
		needles.map((d, i) => `<path d="${d}" fill="none" stroke="${["#1f3d26", "#31583a", "#527a4d"][i]}" stroke-width="1.7"/>`).join("") +
		berries.join("")
	);
}

/** Ramita desnuda con algo cada poco: flores, hojas secas o brotes de sauce */
function twigBranch(main: Curve, length: number, random: () => number, bark: string, perCurve: [number, number], bud: (random: () => number, i: number, angle: number) => string) {
	const curves = [main, ...twigs(main, length, random)];
	const wood = curves.map((curve, i) => `<path d="${toPath(curve)}" fill="none" stroke="${bark}" stroke-width="${i ? 2.8 : 5}" stroke-linecap="round"/>`);
	const buds = curves.flatMap((curve, c) => {
		const count = perCurve[c ? 1 : 0];
		return Array.from({ length: count }, (_, i) => {
			const t = (i + 1) / count;
			const [x, y] = pointAt(curve, t);
			return place(x, y, 1, 0, bud(random, i + 1, angleAt(curve, t) * DEG));
		});
	});
	return wood.join("") + buds.join("");
}

const CATKIN = `<path d="M0 3C-6 -1 -6 -13 0 -17C6 -13 6 -1 0 3z" fill="#d9d5c8" stroke="#8b8573" stroke-width=".8"/><path d="M-2.5 -2V-12M0 0V-14M2.5 -2V-12" stroke="#fff" stroke-dasharray="1.5 1.5"/><path d="M-4 1Q0 -5 4 1Q0 6 -4 1" fill="#7a4a2c"/>`;
const SPROUT = `<path d="M0 0C-6 -6 -4 -16 0 -22C4 -16 6 -6 0 0z" fill="#8fae5c" stroke="#4d6a2b" stroke-width=".8"/>`;

/** Una rama que nace en (0,0) y crece hacia la derecha */
function branch(festivity: Festivity, length: number, seed: number) {
	const random = seeded(seed);
	const main: Curve = [0, 0, length * 0.5, -length * (0.08 + random() * 0.12), length, length * (random() * 0.2 - 0.02)];
	switch (festivity) {
		case "christmas":
			return firBranch(main, length, random);
		case "chinese":
			return twigBranch(main, length, random, "#4b2e22", [4, 2], (rnd) =>
				rnd() < 0.36 ? '<circle r="4" fill="#c23b4e" stroke="#7a1a2b" stroke-width=".8"/>' : place(0, 0, 1, rnd() * 72, plumFlower(9 + rnd() * 3.5, pick(["#f3b9c3", "#e88c9c", "#f8d7d9"], rnd()))),
			);
		case "halloween":
			return twigBranch(main, length, random, "#3d2a1e", [4, 2], (rnd, _, angle) => place(0, 0, 0.6 + rnd() * 0.45, angle + 90 + (rnd() - 0.5) * 130, mapleLeaf(pick(AUTUMN, rnd()))));
		case "easter":
			return twigBranch(main, length, random, "#5f4128", [7, 4], (rnd, i, angle) => {
				const way = i % 2 ? 1 : -1;
				return place(0, 0, 1, angle + 90 + way * 24, CATKIN) + (rnd() < 0.4 ? place(0, 0, 1, angle + 90 - way * 48, SPROUT) : "");
			});
		case "patrick":
			return Array.from({ length: 5 }, (_, i) => {
				const angle = -0.8 + i * 0.42 + (random() - 0.5) * 0.16;
				const size = length * (0.4 + random() * 0.55);
				const x = Math.cos(angle) * size;
				const y = Math.sin(angle) * size;
				return `<path d="M0 0Q${(x * 0.5).toFixed(1)} ${(y * 0.5 - 14).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#4d7a35" stroke-width="2.2"/>${place(x, y, 0.85 + random() * 0.4, random() * 120, clover(pick(LEAF_GREENS, random())))}`;
			}).join("");
	}
}

/** Ángulo y largo de cada rama; las que apuntan hacia dentro solo asoman por el canto */
const CORNERS: Record<"top" | "bottom", [number, number][]> = {
	top: [[-112, 118], [-62, 165], [-28, 150], [12, 120], [52, 170], [78, 215]],
	bottom: [[52, 140], [88, 175], [128, 160], [165, 130], [200, 150], [235, 150]],
};

/** Ramo de una esquina en una imagen de 520 px con el nacimiento en el centro */
export function branches(festivity: Festivity, corner: "top" | "bottom") {
	const size = festivity === "patrick" ? 0.75 : 1;
	const shape = CORNERS[corner].map(([angle, length], i) => `<g transform="rotate(${angle})">${branch(festivity, length * size, (corner === "top" ? 11 : 501) + i * 97)}</g>`);
	return toImage(onDesk(-260, -260, 520, 520, isDark(festivity), shape.join("")));
}

/* --- RESTOS --- */

const petal = (color: string) => `<path d="M0 7C-6 3 -5 -7 0 -8C5 -7 6 3 0 7z" fill="${color}" stroke="#8c5566" stroke-width=".7"/>`;

const FALLEN: Record<Festivity, (random: number) => string> = {
	chinese: (n) => petal(pick(["#eaa0ad", "#c5394a", "#f3c3cb"], n)),
	patrick: (n) => (n < 0.5 ? clover(pick(LEAF_GREENS, n * 2)) : cloverLeaf("#4f8437")),
	easter: (n) => (n < 0.55 ? petal(pick(["#f6eef0", "#ecc3cd"], n / 0.55)) : '<path d="M-9 0Q0 -6 10 2" fill="none" stroke="#7f9f4e" stroke-width="2"/>'),
	halloween: (n) => place(0, 0, 0.75, 0, mapleLeaf(pick(AUTUMN, n))),
	christmas: () => '<path d="M0 0L16 3M0 0L15 -4" stroke="#38603c" stroke-width="1.7"/>',
};

/** Azulejo de restos que se repite. Junto a la carpeta hay más, así que se indica de qué lado queda */
function scatter(festivity: Festivity, width: number, height: number, count: number, side?: "left" | "right") {
	const random = seeded(side === "left" ? 4321 : side ? 8765 : 2468);
	const across = () => {
		if (!side) return 20 + random() * (width - 40);
		const away = 12 + random() ** 1.6 * (width - 30);
		return side === "left" ? width - away : away;
	};
	// Repartidos por franjas para que no se amontonen
	const pieces = Array.from({ length: count }, (_, i) => {
		const band = side ? (height - 60) / count : height - 50;
		return place(across(), side ? 30 + (i + random()) * band : 25 + random() * band, 0.7 + random() * 0.5, random() * 360, FALLEN[festivity](random()));
	});
	const flakes = festivity === "christmas" ? Array.from({ length: Math.round((width * height) / 3300) }, () => `<circle cx="${(random() * width).toFixed(1)}" cy="${(random() * height).toFixed(1)}" r="${(0.6 + random() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.35 + random() * 0.6).toFixed(1)}"/>`) : [];
	return `url("${toImage(onDesk(0, 0, width, height, isDark(festivity), pieces.join("") + flakes.join("")))}")`;
}

export const scatterBeside = (festivity: Festivity, side: "left" | "right") => scatter(festivity, 330, 1400, 18, side);
export const scatterFloor = (festivity: Festivity) => scatter(festivity, 1400, 320, 22);

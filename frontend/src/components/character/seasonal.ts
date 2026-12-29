// src/components/character/seasonal.ts
// Piezas que se ganan entrando en la web en cada fiesta. draw.ts pasa sus trazos y las medidas del cuerpo o la cabeza.

import { dark, INK, light } from "./paint";
import type { Pen } from "./special";

export type Tools = Pick<Pen, "P" | "L" | "F" | "inside"> & {
	/** Pieza con volumen: relleno, sombra y contorno encima */
	vol: (d: string, fill: string, shade: string, w?: number) => string;
	/** El trazo y su reflejo alrededor de x = c */
	both: (d: string, f: (d: string) => string, c?: number) => string;
};

/** El torso ya dibujado a medias: su silueta, el busto (solo las mujeres) y el centro del cuerpo */
interface Torso {
	T: string;
	bust: string;
	CX: number;
}

const GOLD = "#ffc928", PINK = "#f2a3ba";
const SHADE = "M166 250H210V370H176Z";
const outline = (d: string) => `<path d="${d}" fill="none" stroke-width="4.4"/>`;
const disc = (x: number, y: number, r: number, f: string, w: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`;

/* ---- Año Nuevo Chino: chaqueta Tang ---- */

export const TANG = "#c4281f";

export function tangJacket({ P, L, vol, inside, both }: Tools, { T, bust, CX }: Torso): string {
	/** Moneda antigua, con su hueco cuadrado */
	const coin = (x: number, y: number) => `<g fill="none" stroke="${GOLD}" stroke-width="1.8"><circle cx="${x}" cy="${y}" r="9"/><rect x="${x - 3.4}" y="${y - 3.4}" width="6.8" height="6.8"/></g>`;
	const knot = (y: number) => {
		const d = `M140 ${y}Q144 ${y - 4} 150 ${y}Q156 ${y - 4} 160 ${y}`;
		return L(d, 5) + L(d, 2.2, GOLD) + disc(150, y, 2.6, GOLD, 1.6);
	};
	return vol(T, TANG, SHADE)
		+ inside(T, coin(125, 299) + coin(177, 299) + coin(121, 334) + coin(180, 334) + L("M100 349Q150 354 200 349", 2.4, GOLD))
		+ bust + L("M150 278L150 355", 2.6) + [291, 307, 323, 339].map(knot).join("")
		// Cuello mao
		+ both("M150 268L150 281Q136 280 126 271L129 259Q138 266 150 268Z", (d) => P(d, TANG, 3.4, 0.6), CX)
		+ both("M150 270.5Q138 269 129 261.5", (d) => L(d, 1.8, GOLD), CX) + outline(T);
}

/* ---- Navidad: suéter con reno y bombillas, del color de ropa elegido ---- */

export function christmasSweater({ P, L, F, vol, inside, both }: Tools, { T, bust, CX }: Torso, color: string): string {
	const zigzag = "M90 287L98 278L106 287L114 278L122 287L130 278L138 287L146 278L154 287L162 278L170 287L178 278L186 287L194 278L202 287L210 278";
	const bulbs = ([[108, 344, "#ffd935"], [122, 342, "#8fd3ee"], [137, 337, "#e8447a"], [152, 343, "#ffd935"], [167, 346, "#8fd3ee"], [183, 338, "#e8447a"]] as const).map(([x, y, f]) => disc(x, y, 3.7, f, 1.8)).join("");
	return vol(T, color, SHADE) + inside(T, F(`${zigzag}V250H90Z`, "#fffdf4") + L(zigzag, 2.6)) + bust
		+ inside(T, L("M100 336Q113 345 125 337Q138 330 150 338Q163 346 176 337Q188 330 200 338", 2.2) + bulbs) + outline(T)
		+ P("M131 260Q150 272 169 260L171 269Q150 284 129 269Z", dark(color, 0.24), 3.4, 0.4) + L("M139 267L138 273M150 270L150 277M161 267L162 273", 1.8)
		// Reno
		+ both("M144 302Q133 300 130 289M134 299Q126 299 123 293", (d) => L(d, 5.4) + L(d, 2.4, "#f3d9a4"), CX)
		+ both("M141 306Q131 303 126 309Q133 315 142 312Z", (d) => P(d, "#a8683a", 2.4, 0.4), CX)
		+ P("M139 303Q150 295 161 303L158 320Q155 328 150 328Q145 328 142 320Z", "#a8683a", 3, 0.8)
		+ F("M144 307h3.4v4h-3.4ZM152.6 307h3.4v4h-3.4Z", INK) + disc(150, 320, 5.4, "#e8251a", 2.4) + F("M147 316.5h3v2h-3Z", "#fff");
}

/* ---- San Patricio: chistera de duende ---- */

export function leprechaunHat({ P, L, F, vol, inside }: Tools): string {
	const green = "#2f7d4a", crown = "M-27 6L-31-45Q0-53 31-45L27 6Q0-3-27 6Z";
	const clover = [0, 120, 240].map((a) => `<path d="M0 0Q-10-4-8-12Q-3-16 0-11Q3-16 8-12Q10-4 0 0Z" transform="rotate(${a})" fill="#8fd06a" stroke-width="2.4"/>`).join("");
	return vol(crown, green, "M12-60H60V30H16Z") + inside(crown, `<path d="M-40 3Q0-7 40 3V-12Q0-22-40-12Z" fill="#2b2622" stroke-width="3"/>`) + outline(crown)
		+ L("M-22-38Q-21-28-20-21", 2.8, light(green, 0.4)) + P("M-10-19L10-19L10 0L-10 0Z", GOLD, 3.2, 0.6) + F("M-5-14H5V-5H-5Z", "#2b2622")
		+ vol("M-50-1Q-40 5-27 5Q0-3 27 5Q40 5 50-1Q53 11 34 14Q0 8-34 14Q-53 11-50-1Z", green, "M18-20H70V30H24Z")
		+ `<g transform="translate(25 -17) rotate(14)">${clover}</g>`;
}

/* ---- Pascua: diadema con orejas de conejo, una doblada ---- */

export function bunnyEars({ L, F, vol }: Tools): string {
	const band = "M-39 12Q-37-9 0-11Q37-9 39 12", fur = "#fffafc";
	return vol("M-25-6Q-40-58-24-68Q-6-64-7-11Z", fur, "M-14-70H0V0H-14Z") + F("M-20-14Q-30-50-22-58Q-12-54-12-15Z", PINK)
		+ vol("M7-11Q6-42 20-50Q46-56 58-28Q59-19 50-20Q42-34 31-32Q25-26 25-6Z", fur, "M24-30Q44-40 60-20V-10H24Z") + F("M12-14Q12-38 21-43Q34-46 43-36Q32-40 25-34Q20-28 19-12Z", PINK)
		+ L(band, 8.4) + L(band, 3.8, PINK);
}

/* ---- Halloween: máscara de espectro con capucha. Tapa la cabeza entera ---- */

/** Lo que sobresale la capucha por encima de la cabeza */
export const HOOD_TOP = 20;

export function specterMask({ P, L, F, inside, both, head, ex, ey, mouth: my, chin, jaw }: Pen, dead: boolean, isRed = false): string {
	const w = Math.max(head.w, head.ear[0], jaw) + 13, top = head.top - HOOD_TOP, low = chin + 6, k = Math.max(head.w, jaw * 0.9) + 1;
	const x = Math.max(ex, 14) + 2, g = k * 0.62, hood = "#5b3f73", bone = isRed ? "#e2503f" : "#dfe9c4";
	const cloth = `M4 ${top}Q${-w - 6} ${top + 2} ${-w - 2} ${ey + 14}Q${-w - 3} ${chin - 14} ${-w - 9} ${chin + 6}L${-w * 0.6} ${chin + 12}L${-w * 0.3} ${chin + 19}L0 ${chin + 13}L${w * 0.3} ${chin + 19}L${w * 0.6} ${chin + 12}L${w + 9} ${chin + 6}Q${w + 3} ${chin - 14} ${w + 2} ${ey + 14}Q${w + 6} ${top + 2} 4 ${top}Z`;
	// Cara ancha, de calabaza sin color
	const face = `M0 ${head.top}Q${-k} ${head.top - 6} ${-k - 2} ${ey + 6}Q${-k - 2} ${low - 4} ${-k * 0.45} ${low}Q0 ${low - 5} ${k * 0.45} ${low}Q${k + 2} ${low - 4} ${k + 2} ${ey + 6}Q${k} ${head.top - 6} 0 ${head.top}Z`;
	// Sonrisa en zigzag, cosida por las puntas
	const grin = `M${-g} ${my - 5}L${-g * 0.6} ${my + 3}L${-g * 0.3} ${my - 3}L0 ${my + 5}L${g * 0.3} ${my - 3}L${g * 0.6} ${my + 3}L${g} ${my - 5}`;
	const eyes = dead
		? both(`M${-x - 7} ${ey - 6}L${-x + 7} ${ey + 8}M${-x + 7} ${ey - 6}L${-x - 7} ${ey + 8}`, (d) => L(d, 5.4))
		: disc(-x, ey + 1, 9.5, INK, 2) + disc(x, ey + 1, 7, INK, 2) + disc(-x + 1, ey + 2, 2.6, "#ffb52e", 0) + disc(x, ey + 2, 2.1, "#ffb52e", 0);
	return P(cloth, hood, 4.4, 1.2) + L(`M${-w + 5} ${ey + 6}Q${-w + 4} ${top + 18} -14 ${top + 9}`, 2.6, light(hood, 0.3))
		+ P(face, bone, 4, 1) + inside(face, F(`M${k * 0.55} ${head.top - 8}H${k + 9}V${low + 5}H${k * 0.2}Q${k * 0.62} ${my} ${k * 0.55} ${head.top - 8}Z`, "#1a1030", 0.14))
		+ eyes + L(grin, 4.2) + both(`M${-g - 4} ${my - 8}L${-g + 4} ${my - 1}`, (d) => L(d, 2.6))
		// Grieta de la frente
		+ L(`M${k * 0.3} ${head.top + 1}L${k * 0.2} ${head.top + 9}L${k * 0.34} ${head.top + 14}`, 2.4);
}

/** Puños de la chaqueta Tang (vueltos, blancos) y del suéter (de canalé) */
export const seasonalCuffs = ({ P, L, both }: Tools, outfit: "tang" | "navidad", color: string, CX: number) =>
	outfit === "tang"
		? both("M87 332L110 331L108 346L88 347Z", (d) => P(d, "#fffdf4", 3.6, 0.8), CX)
		: both("M88 334L109 333L108 345L89 346Z", (d) => P(d, dark(color, 0.2), 3.4, 0.6), CX) + both("M95 335L95 344M102 334L102 344", (d) => L(d, 1.8), CX);

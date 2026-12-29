// src/components/character/gear.ts
// Lo que los personajes agarran, lanzan y reciben en las animaciones de la mesa, cada cosa en su caja.
// Contorno de 5, como el resto de dibujos de la mesa.

import { INK } from "./paint";

interface Drawing {
	w: number;
	h: number;
	body: string;
}

export const GEAR = {
	/** La grapadora de «Atacar» */
	stapler: { w: 120, h: 80, body: '<path d="M10 58h98v12H10z" fill="#33405e"/><path d="M22 48 104 40v16H22z" fill="#c9ced1"/><path d="M12 44Q10 22 34 20L98 8q14 0 14 14t-10 16L22 50q-9 2-10-6z" fill="#2563c9"/><path d="M34 29 96 17" stroke="#8fb6ff" stroke-width="5"/><circle cx="20" cy="54" r="5" fill="#ffd935"/>' },
	potato: { w: 70, h: 54, body: '<path d="M8 28Q8 8 30 7t34 16q4 22-18 25T8 28z" fill="#c9953f"/><path d="M44 10q18 6 16 22-4 12-20 14 14-14 4-36z" fill="#9b6d28" stroke="none"/><path d="M22 20l4 2M34 32l4-1M26 36l3 2M42 20l3 1" stroke-width="3.5"/><path d="M8 28Q8 8 30 7t34 16q4 22-18 25T8 28z"/>' },
	/** El expediente de «Inspección», y uno de sus folios */
	folder: { w: 120, h: 100, body: '<path d="M8 16h40l10 12h54v64H8z" fill="#d9a24f"/><path d="M20 22h80v60H20z" fill="#fffdf4"/><path d="M30 34h50M30 46h56" stroke="#8a857a" stroke-width="4"/><path d="M8 40h104v52H8z" fill="#f0c274"/><path d="M36 58h48v18H36z" fill="#fffdf4" stroke-width="4"/>' },
	sheet: { w: 70, h: 90, body: '<path d="M6 6h58v78H6z" fill="#fffdf4"/><path d="M16 22h38M16 34h38M16 46h28" stroke="#8a857a" stroke-width="4"/>' },
	star: { w: 40, h: 40, body: '<path d="m20 3 5 12 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z" fill="#ffd935" stroke-width="3.5"/>' },
	puff: { w: 60, h: 50, body: '<path d="M14 42Q2 40 6 28 4 14 18 16 24 4 36 10q14-4 14 10 10 8 2 18-8 8-18 4-10 6-20 0z" fill="#fffdf4" stroke-width="3.5"/>' },
	staple: { w: 60, h: 30, body: `<path d="M8 26V8h44v18" stroke="${INK}" stroke-width="12"/><path d="M8 26V8h44v18" stroke="#dfe5e8" stroke-width="5"/>` },
	/** El mismo dibujo que lleva su carta */
	launcher: { w: 102, h: 76, body: '<image href="/cards/potato_launcher.png" width="102" height="76"/>' },
	/** El dorso de una carta de la mano */
	card: {
		w: 70,
		h: 100,
		body: '<path d="M4 4h62v92H4z" fill="#1f5a5e"/><path d="M10 10h50v80H10z" stroke="#fdf6e6" stroke-width="3"/><text x="35" y="59" text-anchor="middle" font-family="Londrina Solid" font-weight="900" font-size="26" fill="#ffd935" stroke="none">CR</text>',
	},
} satisfies Record<string, Drawing>;

export type Gear = keyof typeof GEAR;

const STROKE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"`;

/** Un dibujo suelto, que ocupa todo el ancho de donde se ponga */
export const drawing = (w: number, h: number, body: string) => `<svg viewBox="0 0 ${w} ${h}" ${STROKE}>${body}</svg>`;
export const gearSvg = (gear: Gear) => drawing(GEAR[gear].w, GEAR[gear].h, GEAR[gear].body);

/** El dibujo dentro del personaje: `width` de ancho, centrado en (x, y) y mirando hacia `flip` */
export function gearIn(gear: Gear | Drawing, width: number, x = 0, y = 0, flip = 1): string {
	const { w, h, body } = typeof gear === "string" ? GEAR[gear] : gear;
	const k = width / w;
	return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(flip * k).toFixed(4)} ${k.toFixed(4)}) translate(${-w / 2} ${-h / 2})" ${STROKE}>${body}</g>`;
}

/** La taza y la jarra, en la mano de quien bebe: el (0, 0) es la palma */
const hold = (body: string) => `<g transform="scale(1.2) translate(-26 0)">${body}</g>`;
export const DRINKS = {
	cup: hold(
		'<path d="M17-9Q33-10 30 3Q28 13 15 11" stroke-width="9.500"/><path d="M17-9Q33-10 30 3Q28 13 15 11" stroke="#fffdf6" stroke-width="3"/>'
		+ '<path d="M-20-17H20L15 17Q0 22-15 17Z" fill="#fffdf6"/><path d="M-20-17H20L18.500-7H-18.500Z" fill="#a8432c"/>'),
	mug: hold(
		'<path d="M16-12H29Q33 0 28 12H16" stroke-width="9.500"/><path d="M16-12H29Q33 0 28 12H16" stroke="#e9f1f2" stroke-width="3"/>'
		+ '<path d="M-18-16H18L16 22H-16Z" fill="#ffb92e"/><path d="M-8-4V14M4-4V14" stroke="#ffe08a" stroke-width="4"/>'
		+ '<path d="M-21-13Q-27-24-15-25Q-10-34 0-28Q11-34 15-25Q27-23 21-13Q10-8 0-13Q-11-8-21-13Z" fill="#fffdf6"/>'),
};

/** El fogonazo de quien explota */
export const blast = drawing(200, 200, (() => {
	const star = (far: number, near: number) => "M" + Array.from({ length: 24 }, (_, i) => {
		const a = (i / 24) * Math.PI * 2, r = i % 2 ? near : far * (i % 4 ? 0.86 : 1);
		return `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
	}).join("L") + "Z";
	return `<path d="${star(96, 62)}" fill="#e23b2e"/><path d="${star(72, 46)}" fill="#ffb92e" stroke="none"/><path d="${star(46, 30)}" fill="#fffdf4" stroke="none"/>`;
})());

/** La mano que se estira para robar, con la palma hacia abajo */
export const grabbingHand = (skin: string) =>
	drawing(80, 70, `<path d="M10 20Q24 8 44 12l24 4q8 2 6 9t-10 5q10 3 8 10t-11 4q6 4 3 9t-11 2Q40 60 24 58L8 52z" fill="${skin}"/><path d="M46 30h16M44 43h16" stroke-width="3.5"/>`);

/** Colores de los efectos */
export const FX = { spark: "#ffd935", air: "#fff", shield: "#8fd3ff", mash: "#ffe9a8", hurt: "#e23b2e", heal: "#57b53e", paper: "#fbf6e6" };

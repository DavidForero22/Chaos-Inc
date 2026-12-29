// src/components/character/gestures.ts
// Las caras de un instante: las que ponen los personajes mientras actúan en la mesa (game/animations).
// No se eligen en el editor. Mismas medidas que draw.ts; `p` trae los trazos y dónde va cada cosa.

import { dark, INK } from "./paint";
import type { Mood } from "./pieces";
import type { Face, Pen } from "./special";

export type Gesture = "golpe" | "atontado" | "grito" | "susto" | "alivio" | "dormido" | "picaro" | "rabia" | "furioso";

const SIDES = [-1, 1];
const RED = "#5b1520", TEETH = "#fffdf0", TONGUE = "#d9566a", VEIN = "#d2483c";
const ball = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf4" stroke-width="3.4"/>`;
const dot = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="none"/>`;
const blush = (p: Pen) => SIDES.map((s) => `<ellipse cx="${s * p.ex * 1.6}" cy="${p.nose + 10}" rx="9" ry="5.5" fill="#e8574a" stroke="none" opacity=".5"/>`).join("");
/** Boca abierta: por dentro, los dientes de arriba y la lengua */
const open = (p: Pen, d: string, hasTongue = true) =>
	p.P(d, RED, 3.8, 0.8)
	+ p.inside(d, p.P(`M${p.m(-24, -16)}L${p.m(24, -16)}L${p.m(22, -5)}Q${p.m(0, -2)} ${p.m(-22, -5)}Z`, TEETH, 2.4, 0) + (hasTongue ? p.F(`M${p.m(-13, 18)}Q${p.m(0, 2)} ${p.m(13, 18)}Z`, TONGUE) : ""))
	+ `<path d="${d}" fill="none" stroke-width="3.8"/>`;
const tear = (p: Pen, s: number) => {
	const x = s * (p.ex + 13), y = p.ey + 12;
	return `<path d="M${x} ${y}q${s * 6} 9 ${s * 4} 14a5 5 0 0 1 ${-s * 9} -1q0 -5 ${s * 5} -13z" fill="#8fd3ee" stroke-width="2.6"/>`;
};

/** Fuera de sí: ojos desorbitados, dientes apretados y la vena de la frente */
const rage = (p: Pen): Face => {
	const d = `M${p.m(-22, -9)}Q${p.m(0, -13)} ${p.m(22, -10)}Q${p.m(27, 1)} ${p.m(23, 12)}Q${p.m(0, 7)} ${p.m(-23, 13)}Q${p.m(-27, 1)} ${p.m(-22, -9)}Z`;
	const x = Math.max(p.ex, 15.5), y = p.ey, top = p.head.top;
	return {
		eyes: SIDES.map((s) =>
			ball(s * x, y, s < 0 ? 14 : 12.5) + dot(s * (x - 2), y + 2, 2.4)
			+ p.L(`M${s * (x + 11)} ${y - 3}l${-s * 5} 2M${s * (x + 11)} ${y + 5}l${-s * 6} -1M${s * (x - 7)} ${y + 9}l${s * 3} -4`, 1.8, VEIN)),
		brows: SIDES.map((s) => p.P(`M${s * (x - 13)} ${y - 5}L${s * (x + 14)} ${y - 21}L${s * (x + 15)} ${y - 13}L${s * (x - 11)} ${y + 2}Z`, INK, 2, 0)).join("")
			+ p.L(`M-3 ${y - 14}L-2 ${y - 5}M4 ${y - 15}L3 ${y - 5}`, 2.6)
			+ p.L(`M${p.head.w * 0.42} ${top + 5}q4 6 9 5q-6 3 -5 9M${p.head.w * 0.42 + 13} ${top + 8}q-3 4 0 8`, 3.2),
		mouth: p.P(d, TEETH, 3.8, 0.8)
			+ p.inside(d, p.L(`M${p.m(-32, 1)}Q${p.m(0, -3)} ${p.m(32, 1)}` + [-18, -11, -4, 4, 11, 18].map((k) => `M${p.m(k * 0.9, -16)}L${p.m(k * 1.1, 16)}`).join(""), 2))
			+ `<path d="${d}" fill="none" stroke-width="3.8"/>` + p.L(`M${p.m(-29, -9)}Q${p.m(-34, 2)} ${p.m(-31, 12)}M${p.m(29, -9)}Q${p.m(34, 2)} ${p.m(31, 12)}`, 2.6),
	};
};

export const GESTURES: Record<Gesture, (p: Pen) => Face> = {
	golpe: (p) => {
		const d = `M${p.m(-15, -7)}Q${p.m(0, -12)} ${p.m(15, -7)}Q${p.m(22, 0)} ${p.m(24, 12)}Q${p.m(0, 5)} ${p.m(-24, 12)}Q${p.m(-22, 0)} ${p.m(-15, -7)}Z`;
		return {
			eyes: SIDES.map((s) => p.L(`M${s * (p.ex - 11)} ${p.ey + 5}Q${s * p.ex} ${p.ey - 2} ${s * (p.ex + 12)} ${p.ey + 6}`, 5.4) + p.L(`M${s * (p.ex - 7)} ${p.ey + 11}Q${s * (p.ex + 2)} ${p.ey + 8} ${s * (p.ex + 10)} ${p.ey + 13}M${s * (p.ex + 13)} ${p.ey + 1}l${s * 7} -4M${s * (p.ex + 14)} ${p.ey + 7}l${s * 8} 1`, 2.6)),
			brows: SIDES.map((s) => p.P(`M${s * (p.ex - 14)} ${p.ey - 5}L${s * (p.ex + 12)} ${p.ey - 13}L${s * (p.ex + 13)} ${p.ey - 7}L${s * (p.ex - 12)} ${p.ey + 2}Z`, INK, 2, 0)).join("") + p.L(`M-3 ${p.ey - 15}L-2 ${p.ey - 6}M4 ${p.ey - 16}L3 ${p.ey - 6}`, 2.6),
			mouth: p.P(d, TEETH, 3.8, 0.8) + p.inside(d, p.L(`M${p.m(-30, 1)}Q${p.m(0, -5)} ${p.m(30, 1)}` + [-14, -7, 0, 7, 14].map((x) => `M${p.m(x * 0.8, -14)}L${p.m(x * 1.2, 14)}`).join(""), 2)) + `<path d="${d}" fill="none" stroke-width="3.8"/>` + p.L(`M${p.m(-27, -9)}Q${p.m(-32, 2)} ${p.m(-30, 12)}M${p.m(27, -9)}Q${p.m(32, 2)} ${p.m(30, 12)}`, 2.6),
			under: tear(p, 1)
		};
	},
	atontado: (p) => ({
		eyes: SIDES.map((s) => {
			const x = s * Math.max(p.ex, 15), y = p.ey, r = s < 0 ? 14 : 11.5;
			return ball(x, y, r) + p.L(`M${x} ${y}q3 -3 4 1q0 5 -5 4.500q-6 -1 -4.5 -7q2 -6 8 -4.500q7 2 6 9`, 2.6);
		}),
		brows: p.L(`M${-p.ex - 11} ${p.ey - 19}Q${-p.ex} ${p.ey - 29} ${-p.ex + 9} ${p.ey - 21}`, 5) + p.L(`M${p.ex - 9} ${p.ey - 15}L${p.ex + 11} ${p.ey - 17}`, 5),
		mouth: open(p, `M${p.m(-17, -4)}Q${p.m(-6, -9)} ${p.m(4, -4)}Q${p.m(11, 0)} ${p.m(18, -5)}Q${p.m(18, 8)} ${p.m(5, 10)}Q${p.m(-12, 11)} ${p.m(-17, -4)}Z`, false) + p.P(`M${p.m(0, 4)}Q${p.m(0, 20)} ${p.m(7, 20)}Q${p.m(14, 19)} ${p.m(12, 4)}Z`, TONGUE, 3, 0.4),
		under: blush(p)
	}),
	grito: (p) => ({
		eyes: SIDES.map((s) => {
			const x = s * p.ex, y = p.ey;
			return ball(x, y, 11.5) + dot(x - s * 2, y + 1, 3.2) + p.P(`M${x - s * 14} ${y + 1}L${x + s * 14} ${y - 9}L${x + s * 13} ${y - 15}L${x - s * 14} ${y - 13}Z`, dark(p.skin, 0.14), 3, 0);
		}),
		brows: SIDES.map((s) => p.L(`M${s * (p.ex - 11)} ${p.ey - 5}L${s * (p.ex + 13)} ${p.ey - 18}`, 6.5)).join(""),
		mouth: open(p, `M${p.m(-20, -10)}Q${p.m(0, -15)} ${p.m(20, -11)}Q${p.m(25, 12)} ${p.m(1, 18)}Q${p.m(-24, 13)} ${p.m(-20, -10)}Z`)
	}),
	susto: (p) => ({
		eyes: SIDES.map((s) => ball(s * Math.max(p.ex, 15), p.ey, 14) + dot(s * Math.max(p.ex, 15), p.ey, 2.6)),
		brows: SIDES.map((s) => p.L(`M${s * p.ex - 9} ${p.ey - 21 - (s < 0 ? 0 : 2)}Q${s * p.ex} ${p.ey - 29} ${s * p.ex + 9} ${p.ey - 21}`, 4.8)).join(""),
		mouth: p.P(`M${p.m(-8, 2)}Q${p.m(-8, -10)} ${p.m(0, -10)}Q${p.m(9, -10)} ${p.m(9, 2)}Q${p.m(9, 15)} ${p.m(0, 15)}Q${p.m(-8, 15)} ${p.m(-8, 2)}Z`, RED, 3.8, 0.6)
	}),
	alivio: (p) => ({
		eyes: SIDES.map((s) => p.L(`M${s * p.ex - 10} ${p.ey + 4}Q${s * p.ex} ${p.ey - 11} ${s * p.ex + 10} ${p.ey + 4}`, 4.8)),
		brows: SIDES.map((s) => p.L(`M${s * p.ex - 9} ${p.ey - 16}Q${s * p.ex} ${p.ey - 23} ${s * p.ex + 9} ${p.ey - 16}`, 4.6)).join(""),
		mouth: open(p, `M${p.m(-18, -7)}Q${p.m(0, -2)} ${p.m(18, -8)}Q${p.m(17, 11)} ${p.m(0, 12)}Q${p.m(-17, 11)} ${p.m(-18, -7)}Z`),
		under: blush(p)
	}),
	dormido: (p) => ({
		eyes: SIDES.map((s) => p.L(`M${s * p.ex - 10} ${p.ey}Q${s * p.ex} ${p.ey + 9} ${s * p.ex + 10} ${p.ey}`, 4.4)),
		brows: SIDES.map((s) => p.L(`M${s * p.ex - 9} ${p.ey - 13}Q${s * p.ex} ${p.ey - 16} ${s * p.ex + 9} ${p.ey - 13}`, 4.6)).join(""),
		mouth: p.P(`M${p.m(-5, 2)}Q${p.m(-5, -4)} ${p.m(1, -4)}Q${p.m(7, -4)} ${p.m(7, 2)}Q${p.m(7, 9)} ${p.m(1, 9)}Q${p.m(-5, 9)} ${p.m(-5, 2)}Z`, RED, 3.2, 0.4)
	}),
	picaro: (p) => {
		const d = `M${p.m(-22, -8)}Q${p.m(0, 4)} ${p.m(23, -13)}Q${p.m(20, 8)} ${p.m(2, 10)}Q${p.m(-16, 10)} ${p.m(-22, -8)}Z`;
		return {
			eyes: SIDES.map((s) => {
				const x = s * p.ex, y = p.ey;
				return ball(x, y, 11) + dot(x + 4.5, y + 2, 3.6) + p.P(`M${x - 13} ${y - 2}L${x + 13} ${y - 2}L${x + 11} ${y - 13}L${x - 11} ${y - 13}Z`, dark(p.skin, 0.14), 3, 0);
			}),
			brows: p.L(`M${-p.ex - 11} ${p.ey - 12}L${-p.ex + 9} ${p.ey - 7}`, 5.6) + p.L(`M${p.ex - 9} ${p.ey - 17}Q${p.ex + 3} ${p.ey - 28} ${p.ex + 12} ${p.ey - 18}`, 5.4),
			mouth: p.P(d, TEETH, 3.8, 0.8) + p.inside(d, p.L([-13, -6, 1, 8, 15].map((x) => `M${p.m(x, -14)}L${p.m(x * 0.9, 14)}`).join(""), 2)) + `<path d="${d}" fill="none" stroke-width="3.8"/>`
		};
	},
	rabia: rage,
	furioso: rage,
};

/** Rojo de ira. El acero de los bots se pone al rojo */
export const FURY = "#df2b1d";

/** La cara de siempre que más se le parece: para los bots, las cejas y lo que no tiene dibujo propio */
export const NEAREST: Record<Gesture, Mood> = {
	golpe: "herido",
	atontado: "herido",
	grito: "enfadado",
	susto: "agobiado",
	alivio: "neutral",
	dormido: "neutral",
	picaro: "confiado",
	rabia: "enfadado",
	furioso: "enfadado",
};

export const isGesture = (mood: Mood): mood is Gesture => mood in GESTURES;

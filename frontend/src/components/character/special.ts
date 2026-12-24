// src/components/character/special.ts
// Piezas especiales que cambian media cara: los gestos confiado, triste, empanado y
// traumatizado, las cabezas de papada y de chad, el pasamontañas y el puro. draw.ts pasa sus trazos y las medidas de la cabeza.

import { dark, INK, light, mix } from "./paint";

type Stroke = (d: string, w?: number, c?: string) => string;

/** Trazos de draw.ts y medidas de la cabeza que se está dibujando */
export interface Pen {
	/** Pieza cerrada con contorno */
	P: (d: string, fill: string, w?: number, off?: number) => string;
	/** Línea */
	L: Stroke;
	/** Mancha sin contorno */
	F: (d: string, c: string, o?: number) => string;
	/** Dibujo recortado dentro de una pieza */
	inside: (d: string, body: string) => string;
	both: (d: string, f: (d: string) => string) => string;
	/** Punto relativo a la boca */
	m: (x: number, y: number) => string;
	/** Pestañas del ojo (solo las mujeres) */
	lashes: (x: number, y: number, r: number, s: number) => string;
	skin: string;
	head: { d: string; w: number; top: number; ear: number[]; m: number };
	ex: number;
	ey: number;
	nose: number;
	mouth: number;
	chin: number;
	jaw: number;
}

export interface Face {
	/** El izquierdo y el derecho */
	eyes: string[];
	brows: string;
	mouth: string;
	/** Arrugas: van debajo del vello */
	under?: string;
	nose?: string;
}

const WATER = "#8fd3ee";
const SIDES = [-1, 1];
const oval = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}Q${x - rx} ${y - ry} ${x} ${y - ry}Q${x + rx} ${y - ry} ${x + rx} ${y}Q${x + rx} ${y + ry} ${x} ${y + ry}Q${x - rx} ${y + ry} ${x - rx} ${y}Z`;
const dot = (x: number, y: number, r: number, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
const ball = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf4" stroke-width="3.4"/>`;
const ring = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke-width="3.4"/>`;
const edge = (d: string, w: number) => `<path d="${d}" fill="none" stroke-width="${w}"/>`;
/** Agranda o encoge un trazo (solo pares de coordenadas absolutas) desde el punto (0, cy) */
const scale = (d: string, k: number, cy: number) => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, (n) => " " + (i++ % 2 ? (Number(n) - cy) * k + cy : Number(n) * k).toFixed(1)); };

/** Ojos de cachorro a punto de llorar */
export function sadFace({ L, inside, both, m, lashes, ex, ey }: Pen): Face {
	const x0 = Math.max(ex, 16), r = 14;
	return {
		brows: both(`M${x0 - 8} ${ey - 25}Q${x0 - 1} ${ey - 26} ${x0 + 10} ${ey - 19}`, (d) => L(d, 4.6)),
		eyes: SIDES.map((s) => {
			const x = s * x0;
			return lashes(x, ey, r, s) + ball(x, ey, r) + dot(x - s, ey + 1, 10) + dot(x - 4, ey - 4, 3.6, "#fff") + dot(x + 4, ey + 4, 2, "#fff")
				+ inside(oval(x, ey, r), `<path d="M${x - 16} ${ey + 9}Q${x - 6} ${ey + 5} ${x} ${ey + 8}Q${x + 7} ${ey + 11} ${x + 16} ${ey + 7}V${ey + 20}H${x - 16}Z" fill="${WATER}" stroke-width="2"/>`)
				+ ring(x, ey, r);
		}),
		mouth: L(`M${m(-10, 6)}Q${m(-6, 0)} ${m(-3, 4)}Q${m(0, 8)} ${m(3, 4)}Q${m(6, 0)} ${m(10, 6)}`, 3.6) + L(`M${m(-5, 12)}Q${m(0, 15)} ${m(5, 12)}`, 2.4),
	};
}

/** Lo que encoge la cara del empanado, hacia la boca */
export const TINY = 0.62;

/** Un ojo a cada lado, dientes sueltos y baba. draw.ts lo encoge todo con TINY */
export function dazedFace({ L, F, P, inside, m, lashes, skin, head, ex, ey }: Pen): Face {
	const r = 10.5, open = `M${m(-17, -1)}Q${m(-2, 4)} ${m(17, -6)}Q${m(17, 10)} ${m(4, 12)}Q${m(-11, 12)} ${m(-17, -1)}Z`;
	const tooth = (a: number, b: number, y: number, h: number) => P(`M${m(a, y)}L${m(a + 0.5, h)}L${m(b, h)}L${m(b, y)}Z`, "#fffdf0", 2.2, 0);
	return {
		brows: L(`M${-ex - 11} ${ey - 15}Q${-ex + 4} ${ey - 19} 0 ${ey - 14}Q${ex} ${ey - 27} ${ex + 12} ${ey - 20}`, 6),
		eyes: [
			lashes(-ex, ey, r, -1) + ball(-ex, ey, r) + dot(-ex - 3.5, ey + 4, 3.3)
				+ inside(oval(-ex, ey, r), `<path d="M${-ex - 14} ${ey - 16}H${-ex + 14}V${ey + 1}L${-ex - 14} ${ey - 1}Z" fill="${dark(skin, 0.14)}" stroke-width="3"/>`)
				+ ring(-ex, ey, r) + L(`M${-ex - 8} ${ey + 14}Q${-ex} ${ey + 17} ${-ex + 7} ${ey + 13}`, 2),
			lashes(ex, ey, 11.5, 1) + ball(ex, ey, 11.5) + dot(ex + 4.5, ey - 6, 3.5) + L(`M${ex - 8} ${ey + 15}Q${ex + 1} ${ey + 19} ${ex + 9} ${ey + 14}`, 2),
		],
		mouth: P(open, "#5b1520", 3.6, 0.6) + inside(open, tooth(-9, -2, -6, 6) + tooth(6, 11, -8, 3) + F(`M${m(-8, 14)}Q${m(2, 3)} ${m(12, 12)}Z`, "#d9566a")) + edge(open, 3.6)
			+ P(`M${m(-15, 3)}Q${m(-12, 9)} ${m(-9, 9)}L${m(-9, 22)}Q${m(-9, 28)} ${m(-12.5, 28)}Q${m(-16, 28)} ${m(-15.5, 22)}Z`, WATER, 2.6, 0.4),
		under: L(`M-15 ${head.top + 27}Q0 ${head.top + 23} 14 ${head.top + 27}`, 2),
	};
}

/** Cara realista en pleno grito: arrugas, ojos con iris y dentadura entera */
export function traumaFace({ L, F, P, inside, both, m, lashes, skin, head: { m: k }, ex, ey, nose: n, mouth: my }: Pen): Face {
	const lip = mix(skin, "#8c2a1c", 0.6), bag = dark(skin, 0.3);
	const lips = `M${m(-15, -9)}Q${m(-6, -13)} ${m(0, -11)}Q${m(7, -13)} ${m(15, -9)}Q${m(21, 4)} ${m(15, 16)}Q${m(0, 23)} ${m(-15, 16)}Q${m(-21, 4)} ${m(-15, -9)}Z`;
	const open = `M${m(-13, -6)}Q${m(0, -9)} ${m(13, -6)}Q${m(17, 4)} ${m(12, 12)}Q${m(0, 17)} ${m(-12, 12)}Q${m(-17, 4)} ${m(-13, -6)}Z`;
	return {
		brows: both(`M${ex - 10} ${ey - 17}Q${ex} ${ey - 21} ${ex + 12} ${ey - 13}`, (d) => L(d, 3.2)),
		eyes: SIDES.map((s) => {
			const x = s * ex, d = `M${x - 12} ${ey + 1}Q${x - 6} ${ey - 9} ${x} ${ey - 9.5}Q${x + 7} ${ey - 9} ${x + 12} ${ey + 1}Q${x + 5} ${ey + 7} ${x} ${ey + 7}Q${x - 6} ${ey + 7} ${x - 12} ${ey + 1}Z`;
			return lashes(x, ey, 10, s) + P(d, "#fffdf4", 2.8, 0)
				+ inside(d, `<circle cx="${x}" cy="${ey - 1}" r="5.9" fill="#a5532a" stroke-width="1.8"/>` + dot(x, ey - 1, 2) + F(`M${x - 13} ${ey - 14}H${x + 13}V${ey - 6.5}H${x - 13}Z`, "#1a1030", 0.22))
				+ L(`M${x - 11} ${ey - 8}Q${x} ${ey - 16} ${x + 11} ${ey - 8}`, 1.8);
		}),
		nose: F(`M-4 ${n - 8}Q-12 ${n + 8}-9 ${n + 13}Q0 ${n + 18} 9 ${n + 13}Q12 ${n + 8} 4 ${n - 8}Z`, mix(skin, "#d6493c", 0.16))
			+ L(`M-4 ${n - 9}Q-6 ${n + 1}-8 ${n + 3}Q-13 ${n + 7}-9 ${n + 12}Q-5 ${n + 13}-4 ${n + 11}Q0 ${n + 16} 4 ${n + 11}Q5 ${n + 13} 9 ${n + 12}Q13 ${n + 7} 8 ${n + 3}Q6 ${n + 1} 4 ${n - 9}`, 2.2)
			+ F(`M-8 ${n + 11}Q-6 ${n + 8}-3 ${n + 11}ZM8 ${n + 11}Q6 ${n + 8} 3 ${n + 11}Z`, INK),
		mouth: P(lips, lip, 2.8, 0.4) + P(open, "#4a1118", 2.4, 0)
			+ inside(open, P(`M${m(-15, -11)}L${m(15, -11)}L${m(13, -1)}Q${m(0, -3)} ${m(-13, -1)}Z`, "#fffdf0", 2, 0)
				+ L([-9, -4.5, 0, 4.5, 9].map((x) => `M${m(x, -10)}L${m(x, -2)}`).join(""), 1.3)
				+ P(`M${m(-14, 18)}L${m(-13, 8)}Q${m(0, 13)} ${m(13, 8)}L${m(14, 18)}Z`, "#fffdf0", 2, 0)
				+ P(`M${m(-10, 11)}Q${m(-9, 2)} ${m(-1, 5)}Q${m(8, 1)} ${m(10, 10)}Q${m(0, 15)} ${m(-10, 11)}Z`, "#e58a7a", 2, 0))
			+ edge(open, 2.4),
		// Ojeras, patas de gallo, frente, entrecejo y mejillas
		under: both(`M${ex - 12} ${ey + 9}Q${ex} ${ey + 17} ${ex + 13} ${ey + 7}L${ex + 10} ${ey + 13}Q${ex} ${ey + 22} ${ex - 11} ${ey + 14}Z`, (d) => F(d, bag, 0.75))
			+ both(`M${ex - 11} ${ey + 11}Q${ex} ${ey + 17} ${ex + 11} ${ey + 10}M${ex - 8} ${ey + 16}Q${ex + 1} ${ey + 21} ${ex + 9} ${ey + 15}`, (d) => L(d, 1.7))
			+ both(`M${ex + 13} ${ey - 3}L${ex + 18} ${ey - 6}M${ex + 13} ${ey + 1}L${ex + 19} ${ey + 1}`, (d) => L(d, 1.6))
			+ L(`M-22 ${ey - 25}Q-12 ${ey - 32} 0 ${ey - 26}Q12 ${ey - 32} 22 ${ey - 25}M-17 ${ey - 31}Q-8 ${ey - 36} 0 ${ey - 31}Q8 ${ey - 36} 17 ${ey - 31}`, 1.8)
			+ both(`M3 ${ey - 14}Q1 ${ey - 8} 3 ${ey - 3}`, (d) => L(d, 1.7))
			+ both(`M11 ${n + 9}Q${20 * k} ${n + 14} ${24 * k} ${my + 14}M${24 * k} ${n + 15}Q${28 * k} ${n + 24} ${25 * k} ${my + 13}`, (d) => L(d, 1.8))
			+ L(`M${m(-8, 22)}Q${m(0, 20)} ${m(8, 22)}`, 1.7),
	};
}

/** Una ceja en alto y media sonrisa de quien va a corregirte */
export function confidentFace({ L, P, inside, m, lashes, skin, ex, ey }: Pen): Face {
	const r = 10.4;
	return {
		brows: L(`M${-ex - 11} ${ey - 12}Q${-ex} ${ey - 17} ${-ex + 10} ${ey - 13}M${ex - 10} ${ey - 17}Q${ex + 1} ${ey - 25} ${ex + 12} ${ey - 19}`, 5.6),
		eyes: SIDES.map((s) => {
			const x = s * ex, d = oval(x, ey, r), lid = ey - (s < 0 ? 0 : 2);
			return lashes(x, ey, r, s) + P(d, "#fffdf4", 3.4, 0)
				+ inside(d, dot(x + 1.5 - s * 1.2, ey + 2, 3.4) + `<path d="M${x - 16} ${ey - 18}H${x + 16}V${lid}H${x - 16}Z" fill="${dark(skin, 0.14)}" stroke-width="3"/>`)
				+ edge(d, 3.4) + L(`M${x - 7} ${ey + 14.5}Q${x} ${ey + 17} ${x + 7} ${ey + 14}`, 2);
		}),
		mouth: L(`M${m(-13, 3)}Q${m(3, 6)} ${m(17, -6)}`, 3.8) + L(`M${m(14, -9)}Q${m(19, -7)} ${m(19, -2)}`, 2.4) + L(`M${m(-5, 11)}Q${m(0, 13)} ${m(6, 10)}`, 2.4),
	};
}

/** Papada, mofletes y frente brillante, con barba de cuello si no lleva otro vello */
export function jowls({ L, F, inside, both, skin, head: { d, w, top } }: Pen, stubble: string | null): string {
	const hairs = [-38, -31, -24, -17, -10, -3, 4, 11, 18, 25, 32, 39].map((x, i) => `M${x} ${(119 - (x * x) / 120).toFixed(1)}q${i % 2 ? 2.5 : -2.5} 3.3 ${i % 3 ? 0.5 : 2} ${6 + (i % 3) * 1.6}`).join("");
	return inside(d, F("M-31 98Q-18 111 0 111Q19 111 32 97Q42 112 20 120Q0 125-20 120Q-42 112-31 98Z", dark(skin, 0.2), 0.7)
			+ (stubble ? F("M-47 100Q-31 104-24 107Q0 121 25 106Q33 103 48 99L52 112Q28 134 0 134Q-28 134-52 113Z", stubble, 0.5) + L(hairs, 2, stubble) : ""))
		+ edge(d, 4.8) + L("M-31 98Q-18 111 0 111Q19 111 32 97", 3)
		+ both("M27 71Q38 76 36 89", (x) => L(x, 2.3))
		+ L(`M${-w * 0.42} ${top + 19}Q${-w * 0.12} ${top + 13} ${w * 0.2} ${top + 15}`, 3.4, light(skin, 0.6)) + dot(w * 0.4, top + 17.5, 1.8, light(skin, 0.6));
}

/** Gesto neutral de la cabeza de chad: mirada entornada y boca seria */
export function chadFace({ L, F, P, inside, both, m, lashes, skin, ex, ey }: Pen): Face {
	return {
		brows: both(`M${ex - 11} ${ey - 10}L${ex + 2} ${ey - 13}Q${ex + 9} ${ey - 13} ${ex + 13} ${ey - 8}`, (d) => L(d, 6.5)),
		eyes: SIDES.map((s) => {
			const x = s * ex, d = `M${x - 10} ${ey - 2}Q${x} ${ey - 7} ${x + 10} ${ey - 2}Q${x + 4} ${ey + 5} ${x} ${ey + 5}Q${x - 5} ${ey + 5} ${x - 10} ${ey - 2}Z`;
			return lashes(x, ey - 1, 9, s) + P(d, "#fffdf4", 3, 0) + inside(d, dot(x - s, ey - 1, 3.8)) + L(`M${x - 6} ${ey + 9}Q${x} ${ey + 11} ${x + 7} ${ey + 8}`, 1.9);
		}),
		mouth: F(`M${m(-15, -4)}Q${m(0, -6)} ${m(16, -6)}Q${m(17, 4)} ${m(8, 6)}Q${m(0, 7)} ${m(-9, 6)}Q${m(-16, 4)} ${m(-15, -4)}Z`, skin)
			+ L(`M${m(-13, 0)}Q${m(2, 1)} ${m(15, -4)}`, 3.6) + L(`M${m(-5, 6)}L${m(6, 5)}`, 2.2),
	};
}

/** Pómulos y hoyuelo de la cabeza de chad, con barba de tres días si no lleva otro vello */
export function chadJaw({ L, F, inside, both, m, head, nose: n, chin, jaw }: Pen, stubble: string | null): string {
	const { w, ear: [, e] } = head;
	const beard = `M${-w - 1} ${e + 3}L${-w + 5} ${e + 5}Q${-w + 5} ${n + 14} ${m(-20, -13)}Q${m(-9, -17)} ${m(0, -12)}Q${m(9, -17)} ${m(20, -13)}Q${w - 5} ${n + 14} ${w - 5} ${e + 5}L${w + 1} ${e + 3}L${jaw + 2} ${chin - 34}L${jaw - 3} ${chin - 18}L${jaw * 0.5} ${chin + 3}Q0 ${chin + 8} ${-jaw * 0.5} ${chin + 3}L${-jaw + 3} ${chin - 18}L${-jaw - 2} ${chin - 34}Z`;
	return (stubble ? inside(head.d, F(beard, stubble, 0.5)) + edge(head.d, 4.8) : "")
		+ L(`M-1 ${chin - 13}Q2 ${chin - 9} 0 ${chin - 4}`, 2.6)
		+ both(`M${w + 1} ${n + 7}Q${w - 9} ${n + 17} ${w - 13} ${n + 30}`, (d) => L(d, 2.3));
}

export const MASK = "#3b404c";

/** Pasamontañas con sus dos huecos. La boca y los ojos ya están dibujados y se ven a través */
export function balaclava({ P, F, head, ex, ey, mouth: my, chin }: Pen, id: string, mood: string): string {
	const sad = mood === "triste", scream = mood === "traumatizado";
	const fit = (d: string) => (mood === "empanado" ? scale(d, TINY, my + 1) : d);
	const low = ey + (sad ? 18 : 13), x = Math.max(ex, sad ? 18 : 0);
	const holes = fit(`M${-x - 14} ${ey - 13}Q0 ${ey - 23} ${x + 14} ${ey - 13}Q${x + 19} ${ey + 2} ${x + 12} ${low}Q0 ${low - 5} ${-x - 12} ${low}Q${-x - 19} ${ey + 2} ${-x - 14} ${ey - 13}Z`)
		+ fit(oval(0, my + (scream ? 5 : 1), 27 * head.m, scream ? 21 : 14));
	const wool = scale(head.d, 1.1, 60) + holes;
	return P(`M-19 ${chin - 14}L19 ${chin - 14}L25 ${chin + 13}Q0 ${chin + 21}-25 ${chin + 13}Z`, dark(MASK), 4, 1)
		+ `<path d="${wool}" fill="${INK}" fill-rule="evenodd" stroke-width="4.4" transform="translate(1.6 1.6)"/><path d="${wool}" fill="${MASK}" fill-rule="evenodd" stroke="none"/>`
		+ `<clipPath id="${id}"><path d="${wool}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${F(`M${head.w * 0.6} -10Q${head.w * 0.5} 60 ${head.w * 0.5} 130H90V-10Z`, dark(MASK, 0.3))}</g>`
		+ edge(wool, 4.4);
}

/** Puro en la comisura, con vitola y un hilo de humo */
export function cigar({ P, L, inside, F, head, mouth }: Pen): string {
	const x = 13 * head.m, y = mouth - 2, d = "M0-5L36-5.6Q40 0 36 5.6L0 5Q-3 0 0-5Z";
	const smoke = `M${(x + 37.8).toFixed(1)} ${(y + 0.4).toFixed(1)}q-7-9 1-17q8-8 0-18q-6-8 1-15`;
	return `<g transform="translate(${x} ${y}) rotate(14)">${P(d, "#8a5230", 3.6, 1)}${inside(d, F("M-5 1H42V20H-5Z", "#5f341d") + F("M28.8-20H44V20H28.8Z", "#c9c4ba") + F("M28.8-20H31.4V20H28.8Z", "#ff6a2b") + F("M9.4-20H16.6V20H9.4Z", "#ffc928") + dot(13, 0, 2.1, "#c8281f"))}${edge(d, 3.6)}</g>`
		+ L(smoke, 7.5) + L(smoke, 3.6, "#f7f4ea");
}

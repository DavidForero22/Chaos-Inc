// src/components/character/draw.ts
// El dibujo del personaje, por piezas. Cada pieza es un trazo cerrado; el contorno engorda
// solo en el lado de la sombra (abajo a la derecha) y los detalles de dentro van más finos.
// Devuelve texto SVG: las opciones deben venir ya comprobadas con toLook().

import type { CharacterLook, Mood } from "./pieces";

export const INK = "#14100f";
const BONE = "#fbf6e6", CX = 150, K = 1.55, CHIN = 270;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, "0")).join("");
const dark = (c: string, k = 0.26) => mix(c, "#1a1030", k), light = (c: string, k = 0.2) => mix(c, "#fff6dd", k);
let uid = 0;

/** Color de la corbata según el de la ropa */
const TIE: Record<string, string> = { "#7a2f3a": "#ffd935", "#33405e": "#c8281f", "#5c7a3f": "#ffd935", "#6a4c86": "#ffd935", "#2f6b63": "#f2b32a", "#c0562c": "#33405e", "#4b4b50": "#c8281f", "#c79a2e": "#7a2f3a" };

/* Coordenadas de la cabeza: x = 0 en el centro, y hacia abajo. w = medio ancho arriba (para el pelo) */
const HEAD = {
	cuadrada: { d: "M-35 16Q-37 58-31 90L-14 107Q4 111 18 107L33 90Q39 54 36 15Q2 5-35 16z", w: 35, top: 9, chin: 108, ear: [35, 52], eye: [16, 47], nose: 58, mouth: 85, m: 1 },
	larga: { d: "M-27 8Q-29 60-26 96L-11 117Q2 120 13 117L27 96Q31 52 28 7Q1-3-27 8z", w: 27.5, top: 1, chin: 118, ear: [28, 50], eye: [13.5, 46], nose: 58, mouth: 92, m: 0.88 },
	ancha: { d: "M-41 22Q-49 58-41 86L-20 108Q2 113 23 108L43 86Q50 56 43 21Q1 6-41 22z", w: 42, top: 12, chin: 110, ear: [45, 54], eye: [18, 50], nose: 60, mouth: 87, m: 1.14 },
	pera: { d: "M-28 15Q-31 46-41 78Q-44 98-27 108Q1 113 28 108Q45 98 42 77Q33 44 29 14Q1 4-28 15z", w: 29.5, top: 8, chin: 110, ear: [34, 52], eye: [14.5, 45], nose: 57, mouth: 87, m: 1.1 },
};

/** Dibuja un personaje. Devuelve lo que va dentro del <svg> (contorno INK, uniones redondas) */
export function drawCharacter(l: Omit<CharacterLook, "mood"> & { mood: Mood }): string {
	const id = "pj" + ++uid, H = HEAD[l.head], dead = l.mood === "despedido", mad = l.mood === "enfadado", worry = l.mood === "agobiado", away = l.mood === "distraido", silly = l.mood === "tonto", woman = l.gender === "mujer", hat = l.hat !== "nada" && l.hat !== "cascos";
	/** Pieza cerrada: primero la misma silueta en negro y corrida, que engorda la línea por la sombra */
	const P = (d: string, fill: string, w = 4.4, off = 1.5) => `<path d="${d}" fill="${INK}" stroke-width="${w}" transform="translate(${off} ${off})"/><path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
	const L = (d: string, w = 2.8, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
	const F = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}" stroke="none"${o < 1 ? ` opacity="${o}"` : ""}/>`;
	let clips = 0; const defs: string[] = [];
	/** Sombras recortadas dentro de una pieza */
	const inside = (d: string, body: string) => { const c = `${id}c${++clips}`; defs.push(`<clipPath id="${c}"><path d="${d}"/></clipPath>`); return `<g clip-path="url(#${c})">${body}</g>`; };
	/** Refleja un trazo (solo pares de coordenadas absolutas) alrededor de x = c */
	const mir = (d: string, c = 0) => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, (n) => " " + (i++ % 2 ? n : +(2 * c - Number(n)).toFixed(2))); };
	const both = (d: string, f: (d: string) => string, c = 0) => f(d) + f(mir(d, c));
	// Una pieza con volumen: relleno, sombra a la derecha y contorno encima
	const vol = (d: string, fill: string, sh: string, w = 4.4) => P(d, fill, w) + inside(d, F(sh, dark(fill))) + `<path d="${d}" fill="none" stroke-width="${w}"/>`;

	/* ---- cuerpo ---- */
	const c = l.color, tie = TIE[c], base = c;
	const ARM = "M112 272Q94 290 87 318L89 344L108 343L109 312Z", HAND = "M90 343Q82 351 84 361Q86 371 95 371Q107 371 108 360L107 343Z", T = woman ? "M111 279Q116 264 132 261Q150 258 168 261Q184 264 189 279Q196 295 196 308Q195 319 190 327Q190 341 193 354Q150 359 107 354Q110 341 110 327Q105 319 104 308Q104 295 111 279Z" : "M107 279Q113 264 132 261Q150 258 168 261Q187 264 193 279Q197 318 194 354Q150 359 106 354Q103 318 107 279Z";
	const bust = woman ? both("M107 316Q122 327 143 317Q128 337 110 329Z", (d) => F(d, "#1a1030", 0.2), CX) + both("M108 318Q117 325 129 322", (d) => L(d, 2.3), CX) : "";
	const legs = P("M111 348L114 388L145 388L150 366L155 388L186 388L189 348Z", "#39435c") + both("M114 386L145 386L145 401L97 401Q98 389 114 386Z", (d) => P(d, "#2a2320", 4, 1), CX);
	const hands = both(HAND, (d) => P(d, l.skin, 4), CX) + both("M92 361L92 367", (d) => L(d, 2.4), CX) + both("M99 361L99 368", (d) => L(d, 2.4), CX);
	const arms = P(ARM, base) + P(mir(ARM, CX), dark(base, 0.12));
	const cuffs = l.outfit === "sudadera" ? both("M88 336L109 335L108 345L89 346Z", (d) => P(d, dark(base, 0.16), 3.4, 0.6), CX) : l.outfit === "traje" ? both("M90 341L108 340L108 346L90 347Z", (d) => P(d, BONE, 3, 0.4), CX) : "";
	const collar = both("M150 271L133 258L126 268L139 287Z", (d) => P(d, l.outfit === "camisa" ? light(base, 0.3) : BONE, 3.6, 0.8), CX), knot = P("M144 270L156 270L155 281L145 281Z", tie, 3.4, 0.6) + P("M145 281L155 281L162 318L151 330L139 319Z", tie, 3.6, 1) + F("M151 282L155 283L161 317L152 327Z", dark(tie, 0.2));
	const torso = {
		traje: () => vol(T, base, "M160 250H210V370H172Z") + bust + P("M129 260Q150 256 171 260L151 333Z", BONE, 3.4, 0) + knot + both("M130 259L118 276L127 291L121 297L150 337L133 286Z", (d) => P(d, light(base, 0.12), 3.6, 0.8), CX) + collar + L("M150 337L150 355", 3) + `<circle cx="157" cy="345" r="2.4" fill="${INK}" stroke="none"/>` + (woman ? "" : L("M169 312L183 310", 2.8)),
		camisa: () => vol(T, base, "M166 250H210V370H176Z") + bust + L("M150 280L150 355", 2.6) + knot + collar + (woman ? "" : P("M166 303L185 302L184 324L176 328L167 324Z", light(base, 0.14), 3, 0.4)) + [340, 350].map((y) => `<circle cx="155" cy="${y}" r="1.8" fill="${INK}" stroke="none"/>`).join(""),
		sudadera: () => vol(T, base, "M166 250H210V370H176Z") + bust + P("M108 277Q118 254 134 260Q150 274 166 260Q182 254 192 277Q176 299 150 299Q124 299 108 277Z", light(base, 0.17)) + F("M130 264Q150 282 170 264Q168 276 150 279Q132 276 130 264Z", dark(base, 0.5)) + L("M138 295L137 319", 3.6, BONE) + L("M162 295L163 314", 3.6, BONE) + P("M126 330Q150 326 174 330L184 355Q150 359 116 355Z", light(base, 0.08), 3.4, 0),
		chaleco: () => vol(T, base, "M166 250H210V370H176Z") + P("M128 262Q150 272 172 262L170 270Q150 281 130 270Z", dark(base, 0.2), 3, 0) + inside(T, both("M90 250L126 250Q140 290 142 366L90 366Z", (d) => P(d, "#e6ec3a", 4, 0.8), CX) + both(woman ? "M90 331L142 331L142 343L90 343Z" : "M90 311L140 311L141 325L90 325Z", (d) => P(d, "#e4e9ec", 3, 0), CX)) + bust + `<path d="${T}" fill="none" stroke-width="4.4"/>`,
	}[l.outfit]();
	const neck = P("M137 246L163 246L165 268Q150 276 135 268Z", dark(l.skin, 0.16));

	/* ---- pelo: se dibuja para una cabeza de 35 de medio ancho y se ajusta a cada una ---- */
	const kx = H.w / 35, hc = l.tint, sheen = light(hc, 0.24), hairs: Record<CharacterLook["hair"], { f: () => string; b?: () => string }> = {
		corto: { f: () => P(hat ? "M-38 48L-38 12Q0-6 38 11L38 47L31 28Q0 10-31 29Z" : "M-38 48Q-46 14-30 1Q-4-14 26-5Q46 3 39 47L31 26Q10 22 0 16Q-14 27-31 27Z", hc) + (hat ? "" : L("M-24 9Q-10-1 8 0", 2.6, sheen)) },
		pompadour: { f: () => { if (hat) return hairs.corto.f(); const lo = l.tint === "#211814" ? light(hc, 0.3) : dark(hc, 0.42); return both("M-38 50Q-42 26-36 8L-24 8Q-31 20-31 31Z", (d) => P(d, dark(hc, 0.3), 4, 1)) + P("M-34 19Q-49 10-45-9Q-39-30-14-36Q14-45 40-35Q62-26 54-8Q50 2 38 3Q46 8 41 18Q34 21 29 17Q18 9 6 12Q-6 8-14 14Q-24 11-34 19Z", hc) + L("M38 3Q23 5 20-6Q19-17 31-18Q40-17 38-9", 3) + L("M-26 11Q-35-6-18-20", 2.5, lo) + L("M-12 9Q-20-9-1-23", 2.5, lo) + L("M4 8Q-1-9 13-22", 2.5, lo) + L("M-28-21Q-8-34 24-32", 2.8, sheen); } },
		rizado: { f: () => P(`M-37 50Q-50 45-44 33Q-55 24-45 14${hat ? "Q-40 4-30 8Q0-4 30 8Q42 4 46 14" : "Q-49-2-34-4Q-30-19-15-13Q-2-27 11-14Q27-20 32-5Q48-4 45 13"}Q55 23 45 33Q51 45 38 50Q38 36 30 28Q22 34 14 25Q3 33-6 24Q-17 34-24 26Q-33 34-37 50Z`, hc) + (hat ? "" : L("M-24 5Q-20-3-12 2", 2.6, sheen) + L("M4-3Q11-7 16 1", 2.6, sheen)) },
		calva: { f: () => both("M-34 58Q-47 55-46 40Q-46 26-35 24Q-31 40-34 58Z", (d) => P(d, hc, 4, 1)) + (hat ? "" : L("M-3 4Q-9-9 2-13", 2.6, INK) + L("M5 4Q14-6 9-15", 2.6, INK)) },
		larga: { b: () => P("M-39 12Q-56 60-50 112Q-36 122-24 114Q0 122 26 114Q39 122 52 111Q57 58 40 12Z", dark(hc, 0.2)), f: () => P(hat ? "M-40 66Q-43 26-37 11Q0-5 38 11Q44 26 41 66Q36 34 6 13Q-28 32-40 66Z" : "M-40 66Q-50 12-26-2Q-8-12 6-4Q34-10 44 18Q47 42 41 66Q37 32 6 11Q-28 30-40 66Z", hc) + (hat ? "" : L("M-31 24Q-24 9-9 4", 2.6, sheen) + L("M36 28Q31 13 19 6", 2.6, sheen)) },
		media: { b: () => P("M-40 14Q-55 44-51 82Q-36 91-26 80L26 80Q38 91 53 81Q56 44 40 14Z", dark(hc, 0.2)), f: () => P(hat ? "M-41 62L-39 11Q0-5 39 10L42 61Q38 46 34 31Q0 36-33 32Q-38 46-41 62Z" : "M-41 62Q-53 12-28-3Q0-15 29-4Q53 11 42 61Q39 44 34 30Q0 35-33 31Q-38 46-41 62Z", hc) + L("M-14 32Q-15 22-11 15", 2.4, dark(hc, 0.5)) + L("M13 32Q14 22 10 15", 2.4, dark(hc, 0.5)) },
		mono: { b: () => hat ? "" : P("M-15 0Q-25-13-17-25Q-7-37 9-34Q25-29 23-13Q21-3 14 2Z", hc) + L("M-9-10Q-7-22 5-24", 2.6, sheen), f: () => P(hat ? "M-38 46L-37 11Q0-5 38 11L39 45Q34 25 2 17Q-30 26-38 46Z" : "M-38 46Q-45 12-24 1Q0-8 25 0Q45 11 39 45Q35 22 6 15Q-28 22-38 46Z", hc) },
		coleta: { b: () => P("M22 6Q58-8 70 18Q80 46 63 82Q59 72 53 79Q50 52 34 34Z", hc) + L("M48 13Q64 24 62 52", 2.6, sheen), f: () => P(hat ? "M-38 50L-37 11Q0-5 38 11L38 34Q8 32-16 20Q-32 30-38 50Z" : "M-38 50Q-48 14-26 0Q0-11 26-1Q43 10 39 34Q8 33-16 18Q-32 28-38 50Z", hc) + P("M34 9L44 4L48 16L39 24Z", "#c8281f", 3.2, 0.6) },
	}, hair = hairs[l.hair], wrap = (x?: string) => x ? `<g transform="translate(0 ${H.top - 9}) scale(${kx.toFixed(3)} 1)">${x}</g>` : "";

	/* ---- cara ---- */
	const ear = (s: number) => { const f = (x: number, y: number) => `${(s * (H.ear[0] + x)).toFixed(1)} ${H.ear[1] + y}`; return P(`M${f(-6, -9)}Q${f(6, -17)} ${f(13, -8)}Q${f(15, 6)} ${f(4, 13)}L${f(-6, 11)}Z`, l.skin, 4, 1) + L(`M${f(3, -6)}Q${f(9, -5)} ${f(4, 4)}`, 2.6); };
	const [ex, ey] = H.eye, eyes = [-1, 1].map((s) => {
		const x = s * ex, r = silly ? (s < 0 ? 12.8 : 9.6) : away ? 11 : worry ? (s < 0 ? 12.4 : 10.8) : s < 0 ? 11.4 : 9.4; if (dead) return L(`M${x - 7} ${ey - 7}L${x + 7} ${ey + 7}M${x + 7} ${ey - 7}L${x - 7} ${ey + 7}`, 4.4);
		const ball = `<circle cx="${x}" cy="${ey}" r="${r}" fill="#fffdf4" stroke-width="3.4"/>`, pupil = `<circle cx="${x + (worry ? 0 : -s * 1.4)}" cy="${ey + (worry ? 0 : 1)}" r="${worry ? 2.1 : 3.5}" fill="${INK}" stroke="none"/>`;
		const lash = woman ? [[0.02, 4.4], [-0.36, 4.8], [-0.72, 3.8]].map(([a, n]) => { const c = Math.cos(a) * s, q = Math.sin(a); return L(`M${(x + c * r).toFixed(1)} ${(ey + q * r).toFixed(1)}L${(x + c * (r + n)).toFixed(1)} ${(ey + q * (r + n) - 1.5).toFixed(1)}`, 2.7); }).join("") : "";
		if (silly) return lash + ball + `<circle cx="${x + s * 4}" cy="${ey + (s < 0 ? 3.5 : -2.5)}" r="3.4" fill="${INK}" stroke="none"/>`;
		if (away) return lash + ball + `<circle cx="${x + 4.6}" cy="${ey - 4.6}" r="3.6" fill="${INK}" stroke="none"/>`;
		if (worry) return lash + ball + pupil + L(`M${x - 8} ${ey + 15}Q${x} ${ey + 19} ${x + 8} ${ey + 15}`, 2.2);
		// párpado: horizontal en reposo, caído hacia la nariz si está enfadado
		const a = ey - (mad ? (s < 0 ? 8 : 1) : 4.6), b = ey - (mad ? (s < 0 ? 1 : 8) : 4.6), cid = `${id}e${s < 0 ? 0 : 1}`; defs.push(`<clipPath id="${cid}"><circle cx="${x}" cy="${ey}" r="${r}"/></clipPath>`);
		return `${lash}<circle cx="${x}" cy="${ey}" r="${r}" fill="#fffdf4" stroke="none"/>${pupil}<g clip-path="url(#${cid})"><path d="M${x - 14} ${ey - 16}H${x + 14}V${b}L${x - 14} ${a}Z" fill="${dark(l.skin, 0.14)}" stroke-width="3"/></g><circle cx="${x}" cy="${ey}" r="${r}" fill="none" stroke-width="3.4"/>`;
	}).join("");
	const by = ey - 16, brow = (s: number) => { const x = s * ex, [i, o, m] = mad ? [6, -3, 0] : worry ? [-7, 1, -5] : dead ? [-3, 2, -2] : away ? (s > 0 ? [-4, -2, -9] : [-2, 1, -5]) : silly ? (s > 0 ? [-3, -3, -9] : [2, 0, -1]) : [-1, 1, s > 0 ? -5 : -3]; if (woman) { const y = by - (mad ? 0.5 : 3), a = mad ? 1 : 4; return `<path d="M${x - s * 8} ${y + i + 1}Q${x + s * 4} ${y + m - a - 2} ${x + s * 13} ${y + o + 1}Q${x + s * 4} ${y + m - a + 3} ${x - s * 8} ${y + i + 1}Z" fill="${INK}" stroke-width="2.4"/>`; }
		return `<path d="M${x - s * 9} ${by + i}Q${x} ${by + m} ${x + s * 11} ${by + o}" fill="none" stroke-width="5.4"/>`; };
	const n = H.nose, nose = { cuadrada: `M1 ${n - 9}Q-5 ${n + 4}-9 ${n + 11}Q-6 ${n + 17} 6 ${n + 14}`, larga: `M0 ${n - 10}Q-2 ${n + 8}-8 ${n + 18}Q-3 ${n + 24} 7 ${n + 19}`, ancha: `M-8 ${n + 3}Q-13 ${n + 13}-4 ${n + 14}Q1 ${n + 19} 6 ${n + 14}Q15 ${n + 12} 9 ${n + 2}`, pera: `M3 ${n - 8}Q0 ${n + 2} 9 ${n + 10}Q8 ${n + 17}-5 ${n + 14}` }[l.head];
	const my = H.mouth + (l.head === "larga" ? 2 : 0), m = (x: number, y: number) => `${(x * H.m).toFixed(1)} ${(my + y).toFixed(1)}`, grille = (d: string, xs: number[]) => P(d, "#fffdf0", 3.4, 0.6) + inside(d, L(xs.map((x) => `M${m(x, -14)}L${m(x * 0.94, 14)}`).join("") + `M${m(-26, 1)}Q${m(0, 3)} ${m(26, 0)}`, 2));
	const mouth = dead ? P(`M${m(4, 1)}L${m(16, 0)}Q${m(19, 15)} ${m(11, 16)}Q${m(5, 15)} ${m(4, 1)}Z`, "#d9566a", 3, 0.4) + L(`M${m(-17, 5)}Q${m(0, -5)} ${m(19, 4)}`, 4)
		: mad ? grille(`M${m(-18, -5)}Q${m(0, -9)} ${m(18, -7)}L${m(20, 8)}Q${m(0, 5)} ${m(-19, 10)}Z`, [-11, -3, 5, 13])
			: away ? P(`M${m(5, -3)}Q${m(11, -7)} ${m(15, -1)}Q${m(16, 7)} ${m(10, 8)}Q${m(4, 7)} ${m(5, -3)}Z`, "#5b1520", 3.2, 0.4) + L(`M${m(-3, 13)}Q${m(5, 16)} ${m(12, 14)}`, 2.4)
			: silly ? (() => { const d = `M${m(-19, -6)}Q${m(0, 1)} ${m(19, -8)}Q${m(18, 9)} ${m(2, 11)}Q${m(-15, 11)} ${m(-19, -6)}Z`; return P(d, "#5b1520", 3.6, 0.6) + inside(d, P(`M${m(-8, -8)}L${m(-7, 4)}L${m(0, 4)}L${m(0, -8)}Z`, "#fffdf0", 2.4, 0) + P(`M${m(0, -8)}L${m(0, 4)}L${m(7, 3)}L${m(8, -8)}Z`, "#fffdf0", 2.4, 0)) + P(`M${m(3, 7)}Q${m(9, 4)} ${m(14, 5)}Q${m(18, 17)} ${m(11, 19)}Q${m(4, 18)} ${m(3, 7)}Z`, "#d9566a", 3, 0.4) + L(`M${m(9, 9)}L${m(10, 14)}`, 2) + L(`M${m(-19, -6)}Q${m(0, 1)} ${m(19, -8)}`, 3.6); })()
			: worry ? grille(`M${m(-21, -5)}Q${m(0, -2)} ${m(21, -6)}Q${m(23, 3)} ${m(19, 8)}Q${m(0, 5)} ${m(-19, 9)}Q${m(-23, 2)} ${m(-21, -5)}Z`, [-14, -7, 0, 7, 14])
				: L(`M${m(-15, 0)}Q${m(1, 6)} ${m(16, -3)}`, 3.8) + L(`M${m(-5, 10)}Q${m(0, 12)} ${m(5, 10)}`, 2.4);
	const low = H.chin, jaw = { cuadrada: 33, larga: 27, ancha: 43, pera: 41 }[l.head], side = { cuadrada: 34.5, larga: 27.5, ancha: 45, pera: 36.5 }[l.head];
	const facial = { nada: "", bigote: `M${m(0, -11)}Q${m(-9, -17)} ${m(-17, -9)}Q${m(-22, -3)} ${m(-28, -5)}Q${m(-23, 6)} ${m(-11, 2)}Q${m(-4, 0)} ${m(0, -4)}Q${m(4, 0)} ${m(11, 2)}Q${m(23, 6)} ${m(28, -5)}Q${m(22, -3)} ${m(17, -9)}Q${m(9, -17)} ${m(0, -11)}Z`,
		perilla: `M${m(-8, 8)}Q${m(0, 5)} ${m(8, 8)}Q${m(12, 14)} ${(9 * H.m).toFixed(1)} ${low + 4}Q${m(4, 0).split(" ")[0]} ${low + 14} 0 ${low + 16}Q${m(-6, 0).split(" ")[0]} ${low + 12} ${(-9 * H.m).toFixed(1)} ${low + 4}Q${m(-12, 14)} ${m(-8, 8)}Z`,
		barba: `M${-side - 1} ${H.ear[1] + 8}Q${-jaw - 4} ${low - 20} ${-jaw * 0.62} ${low + 3}Q0 ${low + 15} ${jaw * 0.66} ${low + 3}Q${jaw + 4} ${low - 20} ${side + 2} ${H.ear[1] + 8}Q${m(27, -4)} ${m(17, -12)}Q${m(8, -16)} ${m(0, -11)}Q${m(-8, -16)} ${m(-17, -12)}Q${m(-27, -4)} ${-side - 1} ${H.ear[1] + 8}Z` }[l.facial];
	const lip = l.facial === "barba" && l.mood === "neutral" ? F(`M${m(-17, -3)}Q${m(0, 1)} ${m(17, -5)}Q${m(20, 4)} ${m(12, 7)}Q${m(0, 10)} ${m(-12, 7)}Q${m(-20, 4)} ${m(-17, -3)}Z`, l.skin) : "";
	const face = P(H.d, l.skin, 4.8, 1.6) + inside(H.d, F(`M${H.w * 0.62}-10Q${H.w * 0.5} 60 ${jaw * 0.66} 84L${jaw * 0.35} 130H80V-10Z`, dark(l.skin, 0.2)) + [-1, 1].map((s) => `<ellipse cx="${s * ex * 1.45}" cy="${n + 13}" rx="8" ry="5" fill="#d6493c" stroke="none" opacity="${mad ? 0.5 : 0.26}"/>`).join("") + (dead ? F("M-80-20H80V140H-80Z", "#7b8f86", 0.38) : "")) + `<path d="${H.d}" fill="none" stroke-width="4.8"/>`;

	/* ---- gafas y gorros ---- */
	const gx = Math.max(ex, 14), rim = (s: number) => [s * gx, ey], temple = `M${-gx - 13} ${ey - 3}L${-H.ear[0]} ${H.ear[1] - 8}M${gx + 13} ${ey - 3}L${H.ear[0]} ${H.ear[1] - 8}`;
	const glasses = l.glasses === "nada" ? "" : { pasta: () => L(temple, 3.4) + [-1, 1].map((s) => { const [x, y] = rim(s); return `<path d="M${x - 13} ${y - 11}Q${x} ${y - 13} ${x + 13} ${y - 11}L${x + 12} ${y + 10}Q${x} ${y + 13} ${x - 12} ${y + 10}Z" fill="none" stroke-width="5"/>`; }).join(""), monoculo: () => { const x = gx, r = 13.6; return L(`M${x + 11} ${ey + 9}Q${x + 22} ${H.mouth - 4} ${jaw * 0.86} ${H.mouth + 9}Q${jaw * 0.7} ${low + 4} ${jaw * 0.42} ${low + 5}`, 3.6) + L(`M${x + 11} ${ey + 9}Q${x + 22} ${H.mouth - 4} ${jaw * 0.86} ${H.mouth + 9}Q${jaw * 0.7} ${low + 4} ${jaw * 0.42} ${low + 5}`, 1.5, "#e0a52a") + `<circle cx="${x}" cy="${ey}" r="${r}" fill="none" stroke-width="6.4"/><circle cx="${x}" cy="${ey}" r="${r}" fill="none" stroke="#e0a52a" stroke-width="3"/>` + L(`M${x + 3} ${ey - 9}Q${x + 8} ${ey - 7} ${x + 9} ${ey - 2}`, 2, "#fff"); },
		sol: () => L(temple, 3.6) + `<path d="M${-gx - 14} ${ey - 10}Q0 ${ey - 14} ${gx + 14} ${ey - 10}Q${gx + 14} ${ey + 10} ${gx} ${ey + 11}Q${gx - 11} ${ey + 11} 3 ${ey - 2}Q0 ${ey - 4}-3 ${ey - 2}Q${-gx + 11} ${ey + 11} ${-gx} ${ey + 11}Q${-gx - 14} ${ey + 10} ${-gx - 14} ${ey - 10}Z" fill="${INK}" stroke-width="3"/>` + both(`M${-gx - 7} ${ey - 5}L${-gx - 1} ${ey + 4}`, (d) => L(d, 2.8, "#fff")) }[l.glasses]();
	const R = "#c8281f", hk = (kx * 0.94 + 0.06).toFixed(3), hats: Partial<Record<CharacterLook["hat"], () => string>> = {
		 gorra: () => vol("M-40 14Q-43-26 0-29Q43-26 41 13Q0 3-40 14Z", R, "M14-40H60V30H22Q24-10 14-40Z") + L("M0-29Q-9-12-6 6", 2.6) + P("M-9 7Q30-2 62 10Q71 15 66 20Q34 24-6 15Z", dark(R, 0.3)) + P("M-5-29Q0-35 5-29Z", dark(R, 0.3), 3.4, 0),
		cono: () => vol("M-29 5L-8-63Q0-67 8-63L30 5Z", "#f26a1b", "M6-70H50V20H18Z") + inside("M-29 5L-8-63Q0-67 8-63L30 5Z", `<path d="M-40-16Q0-10 40-16V-37Q0-31-40-37Z" fill="#fffdf4" stroke-width="3"/>` + F("M10-34L40-36V-15L15-13Z", "#1a1030", 0.18)) + P("M-46 4Q0-1 46 4L50 14Q0 19-50 14Z", "#d9540c"),
		corona: () => vol("M-38 11L-45-29L-22-9L0-39L23-9L46-30L40 11Q0 19-38 11Z", "#ffc928", "M16-50H60V30H22Z") + ([[0, -2, 5, R], [-23, 0, 3.6, "#2f9fb5"], [23, 0, 3.6, "#2f9fb5"]] as const).map(([x, y, r, f]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="2.6"/>`).join(""),
		fiesta: () => { const d = "M-27 8L2-64L29 7Q0 15-27 8Z"; return vol(d, "#2f9fb5", "M6-70H50V20H14Z") + inside(d, F("M-30-6L30-24V-10L-30 8ZM-20-34L30-50V-38L-20-20Z", "#ffd935") + F("M6-70H50V20H14Z", "#1a1030", 0.14)) + `<path d="${d}" fill="none" stroke-width="4.4"/>` + `<circle cx="2" cy="-66" r="8.500" fill="#e8447a" stroke-width="3.6"/>`; },
	}, isPhones = l.hat === "cascos", e = H.ear, phones = isPhones ? L(`M${-e[0] - 5} ${e[1] - 12}Q${-H.w - 10} ${H.top - 13} 0 ${H.top - 14}Q${H.w + 10} ${H.top - 13} ${e[0] + 5} ${e[1] - 12}`, 7.5) + [-1, 1].map((s) => P(`M${s * (e[0] - 2)} ${e[1] - 16}Q${s * (e[0] + 13)} ${e[1] - 17} ${s * (e[0] + 14)} ${e[1]}Q${s * (e[0] + 13)} ${e[1] + 17} ${s * (e[0] - 2)} ${e[1] + 16}Z`, s < 0 ? R : dark(R, 0.14))).join("") + L(`M${-e[0] - 6} ${e[1] + 17}Q${-e[0] - 5} ${my + 3} ${-jaw * 0.72} ${my + 8}`, 3.4) + `<circle cx="${-jaw * 0.7}" cy="${my + 8}" r="4" fill="${INK}" stroke="none"/>` : "";
	const drops = worry ? [[H.w + 15, 10, 1], [-H.w - 15, 20, 0.8]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${P("M0-11Q9 2 7 7Q0 15-7 7Q-9 2 0-11Z", "#8fd3ee", 3, 0.6)}</g>`).join("") : mad ? L(`M${H.w * 0.38} ${H.top + 14}m0 0`, 0) : "";
	const at = `transform="translate(${CX} ${CHIN - H.chin * K}) scale(${K})"`, stash = facial && l.facial === "bigote" ? P(facial, hc, 3.4, 0.6) : "", hairy = facial && l.facial !== "bigote" ? P(facial, hc, 4, 1) : "";
	const body = `<g ${at}>${wrap(hair.b?.())}</g><g data-legs>${legs}</g>${neck}${arms}${hands}${cuffs}${torso}<g ${at}>${ear(-1)}${ear(1)}${face}${hairy}${lip}${mouth}${stash}${eyes}<g transform="translate(0 ${n}) scale(1.24) translate(0 ${-n})"><path d="${nose}" fill="${dead ? mix(l.skin, "#7b8f86", 0.5) : mix(l.skin, "#d6493c", 0.2)}" stroke-width="3.3"/></g>${wrap(hair.f())}${brow(-1)}${brow(1)}${glasses}${drops}${phones}${hat ? `<g transform="translate(0 ${H.top + 2}) scale(${hk})">${hats[l.hat]?.()}</g>` : ""}</g>`;
	return `<defs>${defs.join("")}</defs>${body}`;
}

/** Lo que sube el pelo y el gorro, en las medidas de la cabeza */
const HAIR_TOP: Record<CharacterLook["hair"], number> = { corto: -14, pompadour: -45, rizado: -27, calva: -17, larga: -13, media: -15, mono: -38, coleta: -12 };
const HAT_TOP: Partial<Record<CharacterLook["hat"], number>> = { gorra: -37, cono: -69, corona: -43, fiesta: -79 };

/**
 * Encuadre cuadrado de la cara, hecho a la medida de cada personaje: del pelo (o el gorro)
 * al cuello. Así las cabezas bajas llenan la foto igual que las altas.
 */
export function faceView({ head, hair, hat }: CharacterLook): string {
	const H = HEAD[head];
	const hatTop = HAT_TOP[hat];
	const over = hatTop !== undefined ? H.top + 2 + hatTop : H.top - 9 + HAIR_TOP[hair];
	const top = CHIN + (Math.min(over, hat === "cascos" ? H.top - 19 : over) - H.chin) * K - 9;
	const size = CHIN + 22 - top;
	// La coleta y la visera asoman por un lado: se centra un poco hacia ellas
	const x = CX - size / 2 + (hat === "gorra" ? 10 : hair === "coleta" ? 14 : 0);
	return [x, top, size, size].map((n) => +n.toFixed(1)).join(" ");
}

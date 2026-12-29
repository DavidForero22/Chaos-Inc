// src/components/character/robot.ts
// Los bots: el mismo compañero, hecho de chapa y remaches. Conserva la cabeza, el peinado, el vello, las gafas y los
// gorros; cambian el rostro, el cuerpo y los brazos. draw.ts pasa sus trazos y las medidas, y decide con isRobot().

import { dark, INK, light } from "./paint";
import type { Gesture } from "./gestures";
import type { Mood } from "./pieces";
import type { Tools } from "./seasonal";

interface Frame extends Tools {
	/** Silueta de la cabeza y sus medidas (draw.ts, HEAD) */
	head: { d: string; w: number; ear: number[] };
	ex: number;
	ey: number;
	nose: number;
	mouth: number;
	chin: number;
	jaw: number;
	/** Punto relativo a la boca */
	m: (x: number, y: number) => string;
	mood: Mood;
	/** Lo que hace en la mesa: cambia la boca; las cejas van con `mood` */
	gesture?: Gesture;
	/** El tono del acero */
	steel: string;
	/** El color de la americana y el de la corbata */
	coat: string;
	tie: string;
	/** Silueta del torso, el busto (solo las mujeres) y el centro del cuerpo */
	T: string;
	bust: string;
	CX: number;
}

export interface Robot {
	legs: string;
	neck: string;
	arms: string;
	torso: string;
	/** Tornillos de las orejas: van debajo de la cabeza */
	ears: string;
	face: string;
	mouth: string;
	nose: string;
	brows: string;
	/** Vapor si está enfadado, gotas de aceite si está a punto de caer */
	extras: string;
}

/** Metal del antebrazo: también el del brazo estirado al robar una carta */
export const TUBE = "#9aa7af";
/** El de las piernas, y el latón de tuercas y codos */
const LEG = "#8d99a1", BRASS = "#d9b45a", TEETH = "#f3efe2";

/** Medio ancho y medio alto de la boca abierta en cada gesto */
const GAPE: Partial<Record<Gesture, [number, number]>> = { grito: [20, 14], susto: [9, 12], alivio: [18, 8], dormido: [7, 6], atontado: [15, 8] };

const edge = (d: string, w: number) => `<path d="${d}" fill="none" stroke-width="${w}"/>`;
const dot = (x: number, y: number, r: number, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
const disc = (x: number, y: number, r: number, fill: string, w: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${w}"/>`;
const rivet = (x: number, y: number) => disc(+x.toFixed(1), +y.toFixed(1), 2.3, "#dfe6e8", 1.7);
const place = (transform: string, content: string) => `<g transform="${transform}">${content}</g>`;

export function drawRobot({ P, L, F, inside, both, head, ex, ey, nose: n, mouth: my, chin, jaw, m, mood, gesture, steel, coat, tie, T, bust, CX }: Frame): Robot {
	const W = head.w, mad = mood === "enfadado", worry = mood === "agobiado", dead = mood === "despedido", hurt = mood === "herido";

	/** Plancha: brillos a la izquierda, sombra a la derecha y el contorno encima */
	const plate = (d: string, fill: string, shade: string, shine: string, w = 4.6) => P(d, fill, w) + inside(d, F(shade, dark(fill, 0.3)) + F(shine, light(fill, 0.62), 0.85)) + edge(d, w);
	const tube = (d: string, fill: string, shine: string) => P(d, fill, 4, 1.2) + inside(d, F(shine, light(fill, 0.6), 0.8)) + edge(d, 4);

	/* ---- cuerpo ---- */
	const legs = P("M112 344L188 344L184 362L116 362Z", dark(LEG, 0.42), 4)
		+ both("M118 356L142 356L141 390L120 390Z", (d) => tube(d, LEG, "M122 350L127 350L127 392L122 392ZM163 350L168 350L168 392L163 392Z"), CX)
		+ both("M119 371L142 371M119 378L142 378", (d) => L(d, 2.4), CX)
		+ both("M112 386L145 386L146 402L96 402Q97 389 112 386Z", (d) => P(d, "#39424b", 4, 1), CX);
	const neck = P("M137 244L163 244L163 272L137 272Z", "#6d7981", 4) + L("M137 251H163M137 258H163M137 265H163", 2.6);

	// Brazos por piezas. El codo cae justo donde lo doblan las animaciones (limbs.ts)
	const arms = both("M96 280L115 285L109 315L90 312Z", (d) => tube(d, coat, "M99 280L103 281L97 314L93 313ZM201 280L197 281L203 314L207 313Z"), CX)
		+ both("M89 317L108 317L111 345L86 345Z", (d) => tube(d, TUBE, "M92 317L96 317L95 345L90 345ZM208 317L204 317L205 345L210 345Z"), CX)
		+ [98.5, 201.5].map((x) => disc(x, 315.5, 8, BRASS, 3.6) + dot(x, 315.5, 2.2)).join("")
		+ [105.5, 194.5].map((x) => disc(x, 283, 12.5, coat, 4) + F(`M${x - 7} 279Q${x - 4} 274 ${x + 1} 274L${x - 1} 278Q${x - 4} 279 ${x - 5} 282Z`, light(coat, 0.7))).join("")
		+ both("M88 344Q80 351 82 362Q85 373 96 373Q109 372 110 361L109 344Z", (d) => P(d, steel, 4, 1), CX)
		+ both("M92 361L92 368M99 361L99 369", (d) => L(d, 2.4), CX) + both("M88 351Q98 354 108 351", (d) => L(d, 2), CX);

	const torso = plate(T, coat, "M168 240H215V375H176Z", "M115 240H123L119 375H110ZM127 240H130L126 375H123Z") + bust
		+ P("M129 260Q150 256 171 260L151 336Z", "#dfe6e8", 3.4, 0)
		+ P("M144 268L156 268L155 280L145 280Z", tie, 3.4, 0.6) + P("M145 280L155 280L161 316L151 328L140 317Z", tie, 3.6, 1) + F("M151 281L155 281L160 315L152 325Z", dark(tie, 0.24))
		+ both("M130 259L112 276L123 292L117 299L150 340L133 286Z", (d) => P(d, light(coat, 0.16), 3.6, 0.8), CX)
		+ [[121, 281], [179, 281], [135, 316], [165, 316], [113, 347], [126, 347], [174, 347], [187, 347]].map(([x, y]) => rivet(x, y)).join("")
		+ L("M150 340V356", 3);

	/* ---- cabeza ---- */
	const [earX, earY] = head.ear;
	const ears = both(`M${earX - 4} ${earY - 11}L${earX + 6} ${earY - 11}L${earX + 6} ${earY + 11}L${earX - 4} ${earY + 11}Z`, (d) => P(d, dark(LEG, 0.2), 4, 1))
		+ both(`M${earX + 6} ${earY - 7}L${earX + 13} ${earY - 5}L${earX + 13} ${earY + 5}L${earX + 6} ${earY + 7}Z`, (d) => P(d, BRASS, 3.6, 1));
	const face = plate(head.d, steel, `M${W * 0.62}-20Q${W * 0.5} 60 ${jaw * 0.66} 84L${jaw * 0.35} 140H90V-20Z`,
		`M${-W * 0.82}-10H${-W * 0.62}L${-W * 0.7} 140H${-W * 0.95}ZM${-W * 0.52}-10H${-W * 0.45}L${-W * 0.53} 140H${-W * 0.6}Z`, 4.8)
		// Juntas de la frente y de la mandíbula
		+ inside(head.d, L(`M${-W - 14} ${ey - 24}Q0 ${ey - 31} ${W + 14} ${ey - 24}`, 2.8)
			+ L(`M${-jaw - 6} ${n + 21}Q${-jaw * 0.6} ${n + 20} ${m(-24, 14)}Q0 ${chin - 1} ${m(24, 14)}Q${jaw * 0.6} ${n + 20} ${jaw + 6} ${n + 21}`, 2.4))
		+ [-1, 1].map((s) => rivet(s * 0.72 * W, n + 14) + rivet(s * 0.42 * jaw, chin - 8)).join("")
		+ (dead ? inside(head.d, F("M-90-30H90V150H-90Z", "#3b3f45", 0.34)) + edge(head.d, 4.8) : "");

	/** Boca con dientes: alto de arriba y de abajo, medio ancho y cuánto se curvan los bordes */
	const teeth = (top: number, low: number, half: number, topBend: number, lowBend: number) => {
		const d = `M${m(-half, top)}Q${m(0, top + topBend)} ${m(half, top)}L${m(half - 1, low)}Q${m(0, low + lowBend)} ${m(1 - half, low)}Z`, mid = (top + low) / 2;
		return P(d, TEETH, 3.6, 0.8) + inside(d, L([-12, -4, 4, 12].map((x) => `M${m(x, -16)}V${my + 20}`).join(""), 2.4)
			+ (hurt ? F(`M${m(4, -16)}L${m(12, -16)}L${m(12, 20)}L${m(4, 20)}Z`, "#2b2a2c") : L(`M${m(-24, mid)}Q${m(0, mid + (mad ? -3 : 3))} ${m(24, mid)}`, 2.2))) + edge(d, 3.6);
	};
	/** La mandíbula se descuelga: por dentro se ve el hueco, con la fila de dientes de arriba */
	const gape = ([half, tall]: [number, number]) => {
		const d = `M${m(-half, -tall)}L${m(half, -tall)}L${m(half - 2, tall)}L${m(2 - half, tall)}Z`;
		return P(d, "#2b2a2c", 3.6, 0.8) + inside(d, P(`M${m(-half - 4, -tall - 6)}L${m(half + 4, -tall - 6)}L${m(half + 4, -tall * 0.35)}L${m(-half - 4, -tall * 0.35)}Z`, TEETH, 2.4, 0) + L([-12, -4, 4, 12].map((x) => `M${m(x, -tall)}L${m(x, -tall * 0.35)}`).join(""), 2.2)) + edge(d, 3.6);
	};
	const opening = gesture && GAPE[gesture];
	const mouth = opening ? gape(opening) : dead ? L(`M${m(-15, 6)}Q${m(0, -4)} ${m(15, 6)}`, 4.4) + P(`M${m(3, 2)}L${m(13, 5)}L${m(12, 15)}L${m(3, 13)}Z`, TEETH, 2.8)
		: mad ? teeth(-8, 9, 19, -1, -5)
			: worry ? teeth(-6, 9, 21, 3, 2)
				: hurt ? place(`rotate(-7 0 ${my})`, teeth(-5, 7, 18, -5, -4))
					: P(`M${m(-19, -5)}Q${m(0, -7)} ${m(19, -6)}L${m(18, 8)}Q${m(0, 11)} ${m(-18, 9)}Z`, light(steel, 0.35), 3.6, 0.8)
						+ L(`M${m(-12, -1)}Q${m(0, -2)} ${m(12, -1.5)}M${m(-11, 4)}Q${m(0, 5)} ${m(11, 3.5)}`, 3);
	const nut = place(`translate(0 ${n + 4})`, P("M-8 0L-4-7.500L5-7.500L9 0L5 7.500L-4 7.500Z", BRASS, 3.4, 1) + dot(0.5, 0, 2.8));
	const brows = [-1, 1].map((s) => {
		const turn = mad ? s * -20 : worry || hurt ? s * 18 : dead ? s * 10 : s > 0 ? -8 : 0;
		return place(`translate(${s * (ex + 1)} ${ey - (mad ? 14 : 18)}) rotate(${turn})`, P("M-11-3.4L11-3.4L11 3L-11 3Z", dark(steel, 0.5), 3, 0.8));
	}).join("");

	const oil = P("M0-11Q9 2 7 7Q0 15-7 7Q-9 2 0-11Z", "#3b3330", 3, 0.6) + L("M-3 5Q-3 1-1-2", 2, "#a99c8c");
	const steam = P("M-16 10Q-24 2-15-6Q-13-18-1-15Q8-22 15-12Q26-12 25 0Q26 11 13 11Q3 17-4 11Q-11 14-16 10Z", "#fbf4e2", 4, 0.8);
	const extras = gesture ? "" : worry ? place(`translate(${W + 15} 10)`, oil) + place(`translate(${-W - 15} 22) scale(.8)`, oil)
		: mad ? [-1, 1].map((s) => place(`translate(${s * (earX + 19)} ${earY - 17}) scale(${s * 0.62} .62)`, steam)).join("") : "";

	return { legs, neck, arms, torso, ears, face, mouth, nose: nut, brows, extras };
}

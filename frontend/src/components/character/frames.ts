// src/components/character/frames.ts
// Lo que rodea a la cara en una foto: los marcos, que se ganan subiendo de nivel, y los fondos.
// La foto ocupa de 0 a 200 en los dos ejes y los marcos sobresalen de ella. Photo.tsx los junta.

import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format.ts";
import { INK } from "./paint";
import type { CharacterLook } from "./pieces";

const GOLD = "#f2b829", GOLD2 = "#ffdf7a", GOLD3 = "#b97a14";

/** Pieza cerrada con contorno */
const P = (d: string, fill: string, w = 5) => `<path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
/** Mancha sin contorno */
const F = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}" stroke="none"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** Línea */
const L = (d: string, w = 4, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const edge = (w: number) => (w ? `stroke-width="${w}"` : 'stroke="none"');
const R = (x: number, y: number, w: number, h: number, fill: string, line = 5, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${edge(line)}/>`;
const C = (x: number, y: number, r: number, fill: string, line = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${edge(line)}/>`;
const G = (transform: string, inner: string) => `<g transform="${transform}">${inner}</g>`;
/** Rótulo centrado */
const T = (x: number, y: number, size: number, text: string, fill = INK, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${fill}" stroke="none" style="font-family:var(--ar-titulo)" ${extra}>${text}</text>`;
const times = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join("");

/** Cuadrado a una distancia del borde de la foto (hacia dentro si es positiva), con las esquinas redondeadas */
const box = (a: number, q: number) => `M${a + q} ${a}H${200 - a - q}Q${200 - a} ${a} ${200 - a} ${a + q}V${200 - a - q}Q${200 - a} ${200 - a} ${200 - a - q} ${200 - a}H${a + q}Q${a} ${200 - a} ${a} ${200 - a - q}V${a + q}Q${a} ${a} ${a + q} ${a}Z`;
/** Marco cuadrado entre dos distancias al borde, medidas hacia fuera */
const ring = (out: number, inn: number, fill: string, w = 5, q = 0, qi = 0) => `<path fill-rule="evenodd" d="${box(-out, q)}${box(-inn, qi)}" fill="${fill}" stroke-width="${w}"/>`;
/** El mismo, sin contorno */
const sring = (out: number, inn: number, fill: string, o = 1) => `<path fill-rule="evenodd" d="${box(-out, 0)}${box(-inn, 0)}" fill="${fill}" stroke="none"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** El papel de la polaroid: es el único que cambia con el tema */
const sheet = (out: number, w: number) => sring(out, 0, "var(--papel)") + `<path d="${box(-out, 0)}" fill="none" stroke="#0004" stroke-width="${w}"/>`;

/** Las dos cintas que sujetan la foto por arriba */
const corners = (k: number) => [[2, 2, -43], [198, 0, 41]].map(([x, y, a]) => G(`translate(${x} ${y}) rotate(${a}) scale(${k})`, P("M-48-15L48-16L42-9L49-3L43 4L48 11L46 16L-46 15L-42 9L-49 4L-43-3L-48-9Z", "#ecdca4", 4 * k) + F("M-44-11H44V-6H-43Z", "#fff6d6"))).join("");
const HEART = "M0 9C-15-3-9-14 0-6C9-14 15-3 0 9Z";
const cloud = (x: number, y: number, k: number) => G(`translate(${x} ${y}) scale(${k})`, P("M-30 12Q-42 8-34-4Q-32-16-18-13Q-8-26 6-16Q22-22 26-8Q40-4 32 10Q0 18-30 12Z", "#fffdf6", 4.5));
const bill = (x: number, y: number, a: number) => G(`translate(${x} ${y}) rotate(${a})`, R(-60, -27, 120, 54, "#93c47d") + L("M-51-18H51V18H-51Z", 2.5, "#3f7a45") + C(0, 0, 12, "#d5e8bd", 2.5) + L("M-40-7H-24M24 7H40", 3, "#3f7a45") + L("M-3-5Q6-8 4 0Q-6 2-3 6L4 5", 2.6, "#3f7a45"));

interface Frame {
	/** Lo que asoma por detrás de la foto */
	back?: () => string;
	full: () => string;
	/** Para fotos de menos de 70 px: el color y un solo detalle, con líneas más gruesas */
	mini: () => string;
}

export const FRAMES: Record<CharacterLook["frame"], Frame> = {
	base: {
		full: () => sheet(10, 1.5),
		mini: () => sheet(12, 3),
	},
	fragil: {
		// La hoja baja más que la foto, como en una polaroid: ahí va la cinta, sin tapar a nadie
		full: () => `<path fill-rule="evenodd" d="M-8-8H208V240H-8Z${box(0, 0)}" fill="#fffdf6" stroke-width="3"/>` + corners(1)
			+ G("translate(100 226) rotate(-2)", P("M-128-19L126-21L119-12L128-5L120 4L127 12L122 20L-122 21L-127 13L-119 5L-128-3L-121-11Z", "#d8372b") + F("M-121-15H119V-9H-118Z", "#f0685c") + T(0, 12, 32, t("common:frames.fragil"), "#fffdf6", 'letter-spacing="9"')),
		mini: () => sring(12, 0, "#fffdf6") + L(box(-12, 0), 7) + corners(1.25),
	},
	clip: {
		full: () => ((d: string) => L(d, 16) + L(d, 9, "#b9c6cd") + L(d, 3, "#f3f8fa"))("M58 0H16Q0 0 0 16V182Q0 200 18 200H182Q200 200 200 182V4Q200-22 176-22H4Q-22-22-22 4V196Q-22 222 4 222H128"),
		mini: () => ((d: string) => L(d, 32) + L(d, 17, "#b9c6cd") + L(d, 6, "#f3f8fa"))("M70 24V8Q70-4 56-4H12Q-4-4-4 12V188Q-4 204 12 204H188Q204 204 204 188V12Q204-4 188-4H112")
	},
	material: {
		full: () => G("translate(-14 0)", R(-11, 8, 22, 186, "#ff6fae", 5, 4) + F("M-7 12H-1V190H-7Z", "#ffb0d3") + R(-13, 56, 26, 16, "#d94488") + P("M-9 8L-5-10H5L9 8Z", "#fffdf6") + P("M-5-10L-3-20L5-24V-10Z", "#ff9cc8", 4))
			+ G("translate(214 0)", R(-10, 8, 20, 180, "#2563c9", 5, 3) + F("M-6 12H-1V184H-6Z", "#7fa8f5") + R(-10, 130, 20, 12, "#ffd935") + P("M-8 188L-3 212H3L8 188Z", "#c9d3d8", 4.5) + L("M0 212V218", 4) + P("M10 20H18V78L10 72Z", "#1b4793", 4))
			+ P("M-26 188H222V226H-26Z", "#e8c07a") + F("M-22 192H218V198H-22Z", "#f8dfa9") + times(23, i => L(`M${-16 + i * 10.4} 226V${i % 5 ? 217 : 208}`, 3))
			+ P("M6-26H206V-2H6Z", "#ffc928") + F("M8-22H204V-15H8Z", "#ffe78c") + F("M8-10H204V-5H8Z", "#d99a12") + P("M6-26L-26-14L6-2Z", "#f3d7a4") + P("M-14-18.5L-26-14L-14-9.5Z", INK, 2) + R(192, -26, 12, 24, "#c9d3d8", 4) + P("M204-26H218Q226-14 218-2H204Z", "#f58a8a"),
		mini: () => P("M-22-2H2V202H-22Z", "#ff6fae", 8) + P("M198-2H222V202H198Z", "#2563c9", 8) + P("M-22 196H222V222H-22Z", "#e8c07a", 8) + times(6, i => L(`M${10 + i * 36} 222V208`, 8)) + P("M10-24H222V4H10L-24-10Z", "#ffc928", 8) + P("M8-18L-24-10L8-3Z", INK, 3)
	},
	fajo: {
		back: () => bill(30, -6, -9) + bill(150, -9, 7) + bill(-8, 56, -84) + bill(207, 60, 82) + bill(-6, 150, -97) + bill(208, 154, 98) + bill(38, 208, 8) + bill(160, 206, -7) + bill(98, -13, -2),
		full: () => ring(4, -4, "#fffdf6", 4) + G("translate(100 200)", P("M-46-20H46V20H-46Z", "#fffdf6") + F("M-43-17H43V-9H-43ZM-43 9H43V17H-43Z", "#d8372b") + T(0, 7, 19, formatNumber(10000))),
		mini: () => ring(24, 0, "#93c47d", 8) + sring(16, 8, "#3f7a45", .55) + [[100, -12], [100, 212], [-12, 100], [212, 100]].map(([x, y]) => C(x, y, 15, "#e3f2cf", 7)).join("")
	},
	aro: {
		full: () => ring(27, -4, "#33343d", 5, 54, 34) + ring(20, 3, "#fff3cc", 3, 47, 40) + `<path d="${box(-11.5, 43)}" fill="none" stroke="#fff" stroke-width="7"/>`
			+ R(76, 208, 48, 22, "#33343d", 5, 5) + C(100, 219, 5, "#e23b2e", 3)
			+ G("translate(196 -8) rotate(6)", P("M-40-22Q-40-30-32-30H32Q40-30 40-22V8Q40 16 32 16H-12L-26 30L-24 16H-32Q-40 16-40 8Z", "#f0447f") + G("translate(-20 -5) scale(1.05)", F(HEART, "#fff")) + T(13, 2, 23, "99+", "#fff")),
		mini: () => ring(24, -2, "#33343d", 8, 52, 36) + `<g stroke="none">${ring(17, 4, "#fff3cc", 0, 46, 40)}</g>` + C(192, 8, 34, "#f0447f", 8) + G("translate(192 9) scale(2)", F(HEART, "#fff"))
	},
	torre: {
		full: () => ((w: (x: number, y: number, on: boolean) => string) =>
			L("M214-22V-62", 5) + C(214, -62, 5, "#e23b2e", 3.5) + L("M206-40H222", 4)
			+ P("M-30 14H2V214H-30Z", "#35577a") + F("M-27 17H-18V211H-27Z", "#5b83aa") + P("M-34 4H6V16H-34Z", "#c9d3d8")
			+ P("M198-22H232V214H198Z", "#2c4865") + F("M223-19H229V211H223Z", "#1c3049") + P("M194-30H236V-18H194Z", "#c9d3d8")
			+ times(10, i => w(-23, 24 + i * 18.5, i % 3 !== 1) + w(-10, 24 + i * 18.5, i % 4 !== 2)) + times(12, i => w(204, -10 + i * 18.5, i % 4 === 0 || i === 5) + w(216, -10 + i * 18.5, i % 3 === 1))
			+ P("M0-14H200V4H0Z", "#e8e4d8") + F("M4-10H196V-6H4Z", "#fff") + R(48, -38, 104, 28, "#8c1f24", 5, 3) + T(100, -16, 23, "CHAOS", "#ffdf7a", 'letter-spacing="3"')
			+ P("M-42 206H242V224H-42Z", "#8f9ba1") + F("M-38 210H238V214H-38Z", "#c3cdd2"))((x, y, on) => R(x, y, 8, 10, on ? "#ffdf7a" : "#142335", 2)),
		mini: () => P("M-24 6H4V204H-24Z", "#35577a", 8) + P("M196-34H226V204H196Z", "#2c4865", 8) + P("M-24-8H200V10H-24Z", "#c9d3d8", 8) + P("M-28 196H230V222H-28Z", "#8f9ba1", 8) + times(4, i => R(-18, 28 + i * 42, 14, 20, "#ffdf7a", 0) + R(204, -14 + i * 50, 14, 22, "#ffdf7a", 0))
	},
	regleta: {
		full: () => ((w: (d: string, color: string) => string) => w("M30 196V210Q-32 208-22 150Q-8 96-20 50Q-30-20 40-14Q90-8 124-16", "#d8372b") + w("M168 196V212Q230 212 218 156Q208 104 220 60Q232-18 160-12Q120-6 84-16", "#2563c9") + w("M150 196V210Q206 220 206 176Q214 120 206 70Q210 4 168 2Q100-8 38 3Q0 0-4 52Q-10 100-3 140Q-6 200 52 210V196", "#3a9a5b")
			+ P("M8 190H192Q206 190 206 204V222Q206 236 192 236H8Q-6 236-6 222V204Q-6 190 8 190Z", "#f4f1e6") + F("M2 224H198Q196 232 190 232H10Q3 232 2 224Z", "#cfc9b8")
			+ ([[30, "#d8372b"], [66, "#3a9a5b"], [134, "#2563c9"], [168, "#ffc928"]] as const).map(([x, f]) => R(x - 13, 198, 26, 26, f, 4.5, 6) + F(`M${x - 9} 202H${x - 1}V220H${x - 9}Z`, "#fff", .35)).join("") + R(89, 201, 22, 20, "#e23b2e", 4, 3) + F("M93 205H100V217H93Z", "#ff9b8f")
			+ G("translate(34 2) rotate(-7)", P("M-40-24H40V24H-40Z", "#fff27a", 4) + T(0, -3, 19, t("common:frames.no")) + T(0, 16, 19, t("common:frames.tocar"))))((d, f) => L(d, 13) + L(d, 7, f)),
		mini: () => ((w: (d: string, color: string) => string) => w("M8 200V8Q8-8 30-8H110", "#d8372b") + w("M92-8H170Q192-8 192 10V200", "#2563c9") + P("M-22 176H222V222H-22Z", "#f4f1e6", 9) + R(6, 186, 34, 28, "#d8372b", 7, 5) + R(83, 186, 34, 28, "#3a9a5b", 7, 5) + R(160, 186, 34, 28, "#2563c9", 7, 5))((d, f) => L(d, 32) + L(d, 16, f))
	},
	caja: {
		full: () => R(-42, 30, 24, 42, "#6d7b84") + R(-42, 128, 24, 42, "#6d7b84") + ring(30, -2, "#93a3ac", 5, 16, 2) + sring(26, 20, "#d3dde2") + `<path d="M-26 220L-20 214H214V-20L220-26V220Z" fill="#5f6d76" stroke="none"/>` + ring(10, 0, GOLD, 4) + sring(8, 5, GOLD2)
			+ [[-15, -15], [215, -15], [-15, 215], [215, 215], [100, -16], [100, 216], [-16, 100]].map(([x, y]) => C(x, y, 6, "#dfe8ec", 3.5) + L(`M${x - 3} ${y + 3}L${x + 3} ${y - 3}`, 2.5)).join("")
			+ G("translate(216 100)", times(6, i => G(`rotate(${i * 60 + 15})`, L("M0 0V-30", 11) + L("M0 0V-30", 5, "#dfe8ec") + C(0, -31, 6, "#d8372b", 3.5))) + C(0, 0, 14, GOLD) + C(-3, -3, 4, GOLD2, 0)),
		mini: () => ring(28, 0, "#93a3ac", 8, 14) + sring(20, 14, "#dfe8ec") + sring(7, -3, GOLD) + [[-13, -13], [-13, 213], [213, -13], [213, 213]].map(([x, y]) => C(x, y, 8, "#dfe8ec", 5)).join("") + G("translate(212 100)", L("M0-36V36M-31-18L31 18M-31 18L31-18", 12) + C(0, 0, 20, GOLD, 7))
	},
	paracaidas: {
		full: () => ((j: number[]) => times(6, i => L(`M${j[i]}-42L${[-6, 30, 72, 128, 170, 206][i]}-8`, 3))
			+ times(5, i => P(`M100-83Q${100 + (j[i] - 100) * .93}-81 ${j[i]}-42Q${(j[i] + j[i + 1]) / 2}-57 ${j[i + 1]}-42Q${100 + (j[i + 1] - 100) * .93}-81 100-83Z`, i % 2 ? "#fff6da" : GOLD, 4.5)) + L("M12-61Q26-71 46-74", 4, GOLD2) + C(100, -84, 5, GOLD2, 3.5))([-24, 28, 76, 124, 172, 224])
			+ ring(14, 0, GOLD) + sring(11, 7, GOLD2) + sring(4, 1, GOLD3) + [[-7, -7], [207, -7]].map(([x, y]) => C(x, y, 9, GOLD2, 4)).join("")
			+ cloud(-6, 206, .95) + cloud(208, 210, .8) + G("translate(52 218)", P("M-27 2Q-27-24 0-24Q27-24 27 2Q22 16 0 16Q-22 16-27 2Z", "#c99a5b") + P("M-10-23L-15-34Q0-28 14-35L10-23Z", "#e2bc84", 4) + L("M-10-23H10", 4, "#8a5a24") + T(0, 8, 24, "€", "#5b3813")),
		mini: () => P("M100-54Q-20-58-26-18Q0-34 36-18Q68-34 100-18Q132-34 164-18Q200-34 226-18Q220-58 100-54Z", GOLD, 8) + P("M100-54Q42-50 36-18Q68-34 100-18ZM100-54Q158-50 164-18Q132-34 100-18Z", "#fff6da", 6) + ring(18, -2, GOLD, 8) + sring(12, 5, GOLD2)
	},
	oleo: {
		full: () => ring(30, 0, GOLD, 5, 4) + sring(26, 21, GOLD2) + ring(17, 9, "#8c1f24", 3.5) + sring(8, 3, GOLD2) + `<path d="M-27 227L-20 220H220V-20L227-27V227Z" fill="${GOLD3}" stroke="none"/>`
			+ times(7, i => C(26 + i * 24.7, -23, 4, GOLD2, 2.5) + C(26 + i * 24.7, 223, 4, GOLD, 2.5) + C(-23, 26 + i * 24.7, 4, GOLD2, 2.5) + C(223, 26 + i * 24.7, 4, GOLD, 2.5))
			+ [[-18, -18, 0], [218, -18, 90], [218, 218, 180], [-18, 218, 270]].map(([x, y, a]) => G(`translate(${x} ${y}) rotate(${a})`, P("M-20 40Q-28 18-14 8Q-34-2-22-20Q-4-34 8-14Q18-28 40-20Q30-6 18 0Q34 6 24 16Q12 20 8 10Q14 26 4 30Q-6 30-4 16Q-8 34-20 40Z", GOLD, 4.5) + L("M-14 28Q-16 14-4 8M28-14Q14-16 8-4", 3, GOLD2) + C(0, 0, 7, "#d8372b", 3.5))).join("")
			+ G("translate(100 -28)", P("M-36 14L-42-16L-20-2L0-30L20-2L42-16L36 14Q0 4-36 14Z", GOLD) + L("M-28 6Q0-3 28 6", 3, GOLD2) + C(0, -31, 6, "#d8372b", 3.5) + C(-42, -17, 5, GOLD2, 3.5) + C(42, -17, 5, GOLD2, 3.5))
			+ P("M46 202H154L162 218L154 234H46L38 218Z", GOLD2) + T(100, 225, 19, t("common:frames.nivel50"), "#5b3813"),
		mini: () => ring(28, 0, GOLD, 8) + sring(11, 3, "#8c1f24") + sring(23, 17, GOLD2) + [[-14, -14], [214, -14], [-14, 214], [214, 214]].map(([x, y]) => C(x, y, 19, GOLD2, 7)).join("") + G("translate(100 -22) scale(1.25)", P("M-36 16L-40-16L-18-2L0-28L18-2L40-16L36 16Z", GOLD, 7) + C(0, 4, 7, "#d8372b", 3))
	},
};

/** Lo que hay detrás del personaje. El liso es el color de las fotos del tema */
export const BACKDROPS: Record<CharacterLook["backdrop"], (() => string) | null> = {
	liso: null,
	playa: () => P("M0 0H200V200H0Z", "#7fd0ee", 0) + F("M0 0H200V200H0Z", "#7fd0ee") + C(158, 40, 20, "#ffe27a", 0) + F("M0 116H200V150H0Z", "#2f8fc4") + F("M0 128Q50 120 100 130T200 126V134Q150 140 100 136T0 138Z", "#8fdcf0") + F("M0 150Q100 138 200 152V200H0Z", "#f2d493") + L("M28 156Q30 100 46 62", 12) + L("M28 156Q30 100 46 62", 6, "#9b6b3a") + [-150, -100, -40, 10, 60].map(a => G(`translate(46 62) rotate(${a})`, P("M0 0Q24-18 50 2Q22 2 0 0Z", "#4f9a45", 4))).join(""),
	servidores: () => F("M0 0H200V200H0Z", "#1c2c3a") + times(3, i => R(6 + i * 66, -6, 56, 212, "#2f4557", 4) + times(9, j => R(12 + i * 66, 8 + j * 22, 44, 14, "#16222d", 2.5) + C(20 + i * 66, 15 + j * 22, 3, ["#5ad469", "#ffc928", "#5ad469", "#e23b2e"][(i * 3 + j * 5) % 4], 0) + L(`M${30 + i * 66} ${15 + j * 22}H${50 + i * 66}`, 2.5, "#5f7d94"))) + L("M62 200Q70 120 66 60T72-4", 5, "#d8372b") + L("M132 200Q124 130 134 80T128-4", 5, "#2f8fc4"),
	croma: () => F("M0 0H200V200H0Z", "#8f8a80") + F("M0 0H200V24H0Z", "#6d685f") + L("M10 200V8M190 200V8", 7, "#33343d") + P("M4 14H196V204H4Z", "#35c44b") + F("M34 18Q44 110 30 200H48Q58 110 48 18ZM150 18Q142 110 158 200H170Q156 110 164 18Z", "#2aa53e") + L("M4 14H196", 8) + R(20, 6, 10, 18, "#ffc928", 3) + R(170, 6, 10, 18, "#ffc928", 3) + G("translate(179 78) rotate(5) scale(.8)", P("M-21-20H21V20H-21Z", "#fffdf6", 3.5) + T(0, -3, 14, t("common:frames.falta")) + T(0, 12, 14, t("common:frames.playa"))),
	gatito: () => F("M0 0H200V200H0Z", "#c5b79c") + times(10, i => L(`M${i * 22 + 6} 0V200`, 1.6, "#a99a7d")) + F("M0 0H200V10H0Z", "#8a7c62") + G("translate(25 62) rotate(-4) scale(.62)", P("M-34-56H34V52H-34Z", "#7fc4d8", 4.5) + L("M-34-34Q0-26 34-36", 5, "#5b3a22") + P("M-13-32V-18Q-20-10-14 0Q-14 26 0 28Q14 26 14 0Q20-10 13-18V-32", "#f0a04a", 3.5) + P("M-15-10L-17-24L-6-17H6L17-24L15-10Q14 6 0 6Q-14 6-15-10Z", "#f0a04a", 3.5) + C(-6, -7, 2.4, INK, 0) + C(6, -7, 2.4, INK, 0) + L("M-3 0L0 1L3 0", 2) + T(0, 46, 16, t("common:frames.aguanta"))) + G("translate(180 58) rotate(5) scale(.75)", P("M-22-20H22V20H-22Z", "#fff27a", 3.5) + L("M-13-8H13M-13 1H8", 3)),
};

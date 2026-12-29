// src/components/character/wardrobe.ts
// Los trajes de la tienda y el que se gana al comprarla entera. draw.ts pasa sus trazos y las medidas del cuerpo.

import { dark, INK, light } from "./paint";
import type { Tools } from "./seasonal";

export interface Body extends Tools {
	/** Silueta del torso, el busto (solo las mujeres) y las mangas */
	T: string;
	bust: string;
	arms: [string, string];
	CX: number;
	base: string;
	skin: string;
	/** Camisa blanca: cuello y corbata */
	collar: string;
	knot: string;
	shortSleeve: () => string;
}

interface Outfit {
	sleeve?: (base: string) => string;
	legs?: string;
	/** Sustituye a las piernas y los zapatos */
	feet?: (b: Body) => string;
	cuffs?: (b: Body) => string;
	torso: (b: Body) => string;
}

const BONE = "#fbf6e6", GOLD = "#ffc928", SHADE = "M166 250H210V370H176Z", NIGHT = "#25232b";
const outline = (d: string) => `<path d="${d}" fill="none" stroke-width="4.4"/>`;
const disc = (x: number, y: number, r: number, f: string, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`;
const shirtCuffs = ({ P, both, CX }: Body) => both("M89 337L109 336L108 346L90 347Z", (d) => P(d, BONE, 3, 0.4), CX);

/* Telas */
const weave = (d: string, width: number, color: string) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const steps = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
/** Cuadros de camisa: bandas claras que se cruzan y un hilo oscuro en medio */
const checks = (base: string) => {
	const grid = (shift: number) => steps(86, 218, 15).map((x) => `M${x + shift} 250V364`).join("") + steps(258, 363, 15).map((y) => `M80 ${y + shift}H222`).join("");
	return `<g opacity="0.42">${weave(grid(0), 5, light(base, 0.45))}</g>` + weave(grid(7.5), 1.2, dark(base, 0.32));
};
/** Espiga: filas de zigzag, como el paño de un traje caro */
const herringbone = (base: string) => weave(steps(250, 372, 6).map((y) => `M81 ${y}` + "l5 -5l5 5".repeat(14)).join(""), 1.3, light(base, 0.12));

const NOTE = "#a9d79a", CLOTH = "#6fae68", LAPEL = "#4d8a4e", PRINT = "#3f7f46";
/** Paño de billetes cosidos, cada uno un poco torcido */
const banknotes = steps(0, 7, 1).flatMap((row) => steps(0, 5, 1).map((i) =>
	`<g transform="translate(${74 + i * 32 + (row % 2) * 16} ${258 + row * 17.5}) rotate(${((i * 7 + row * 5) % 5) * 3 - 6})"><path d="M-15-8.500H15V8.500H-15Z" fill="${NOTE}" stroke-width="1.9"/><path d="M-12-5.500H12V5.500H-12Z" fill="none" stroke="${PRINT}" stroke-width="1.1"/><circle r="3.9" fill="#e4f3d6" stroke="${PRINT}" stroke-width="1.3"/><path d="M0-2V2" stroke="${PRINT}" stroke-width="1.5"/></g>`)).join("");

export const WARDROBE = {
	/* Por comprar la tienda entera: un traje hecho de billetes */
	billetes: {
		sleeve: () => CLOTH,
		legs: LAPEL,
		cuffs: (b) => b.arms.map((a) => b.inside(a, banknotes) + outline(a)).join("") + shirtCuffs(b),
		torso: ({ P, L, vol, inside, both, T, bust, CX, collar }) =>
			vol(T, CLOTH, "M160 250H210V370H172Z") + inside(T, banknotes) + bust
			+ P("M129 260Q150 256 171 260L151 333Z", BONE, 3.4, 0) + P("M144 279L156 279L160 312L150 326L140 312Z", GOLD, 3.4, 0.6) + P("M143 270H157L155 281H145Z", light(GOLD, 0.2), 3.2, 0.6)
			+ both("M130 259L118 276L127 291L121 297L150 337L133 286Z", (d) => P(d, LAPEL, 3.6, 0.8), CX) + collar + L("M150 337L150 357", 3) + disc(157, 345, 3.6, GOLD) + outline(T),
	},
	/* Nivel 6, Eventual: polo de la empresa con la pegatina del primer día */
	polo: {
		cuffs: ({ shortSleeve, both, L, CX }) => shortSleeve() + both("M91 308Q100 312 109 307", (d) => L(d, 2.4, BONE), CX),
		torso: ({ P, L, F, vol, both, T, bust, CX, base }) =>
			vol(T, base, SHADE) + bust + P("M144 272L156 272L156 309L144 309Z", light(base, 0.16), 3, 0.4) + disc(150, 288, 2, BONE, 1.4) + disc(150, 300, 2, BONE, 1.4)
			+ both("M150 274L134 258L122 269L135 288Z", (d) => P(d, light(base, 0.3), 3.6, 0.8), CX)
			+ `<g transform="rotate(5 177 311)">${P("M160 296L194 296L194 326L160 326Z", "#fffdf4", 3, 0.8)}${F("M161.500 297.500H192.500V307H161.500Z", "#c8281f")}${L("M165 317Q168 310 171 316Q174 321 177 314Q180 310 182 316Q185 320 189 313", 2.2, "#1d3f8f")}</g>`,
	},
	/* Nivel 11, Eficiente: camisa de cuadros con las mangas arriba, corbata y tres bolis en el bolsillo */
	remangada: {
		cuffs: ({ P, L, both, inside, arms, skin, CX, base }) =>
			arms.map((a) => inside(a, checks(base)) + outline(a)).join("") + both("M86 310Q99 317 110 311L108 344L89 345Z", (d) => P(d, skin, 4), CX) + both("M85 303Q98 309 111 302L111 317Q98 324 85 318Z", (d) => P(d, light(base, 0.3), 3.6, 0.8), CX) + both("M87 312Q98 317 110 310", (d) => L(d, 1.8), CX),
		torso: ({ P, L, vol, inside, both, T, bust, CX, base, knot }) =>
			vol(T, base, SHADE) + inside(T, checks(base)) + outline(T) + bust
			+ L("M150 280L150 355", 2.6) + [340, 350].map((y) => disc(155, y, 1.8, INK, 0)).join("") + knot
			+ L("M117 321L116 304M123 321L123 301M129 321L130 305", 5.2) + L("M117 321L116 305", 2.4, "#c8281f") + L("M123 321L123 302", 2.4, "#1d3f8f") + L("M129 321L130 306", 2.4, GOLD)
			+ P("M111 315L135 314L134 335L123 340L112 336Z", light(base, 0.18), 3.2, 0.5)
			+ both("M150 271L133 258L126 268L139 287Z", (d) => P(d, light(base, 0.3), 3.6, 0.8), CX),
	},
	/* Nivel 16, Competente: chaleco de rombos, el del que sabe de verdad cómo va la fotocopiadora */
	rombos: {
		sleeve: () => BONE,
		cuffs: ({ both, L, CX }) => both("M89 334L109 333", (d) => L(d, 2.4), CX),
		torso: ({ P, L, F, vol, inside, both, T, bust, CX, base, collar, knot }) => {
			const rhombs = [116, 150, 184].flatMap((x, i) => [296, 338].map((y) => F(`M${x} ${y - 21}L${x + 17} ${y}L${x} ${y + 21}L${x - 17} ${y}Z`, i === 1 ? dark(base, 0.4) : light(base, 0.5)))).join("");
			const stitches = `<path d="M82 296L150 380M82 338L150 254L218 338M82 254L150 338L218 254M150 380L218 296" fill="none" stroke="${GOLD}" stroke-width="1.8" stroke-dasharray="4 4"/>`;
			return vol(T, base, SHADE) + inside(T, rhombs + stitches + P("M90 344Q150 350 210 344V370H90Z", dark(base, 0.3), 3, 0) + L("M112 348V356M122 349V357M132 350V358M142 350V358M152 350V358M162 350V358M172 350V358M182 349V357M192 348V356", 1.8)) + bust
				+ P("M128 259Q150 256 172 259L151 316Z", BONE, 3.4, 0) + inside("M128 259Q150 256 172 259L151 316Z", knot) + collar
				+ both("M126 262L150 318", (d) => L(d, 8.6) + L(d, 4, dark(base, 0.3)), CX) + outline(T);
		},
	},
	/* Nivel 21, Solvente: el chaleco acolchado de quien habla de fondos */
	acolchado: {
		sleeve: () => "#dbe7f2",
		cuffs: ({ both, L, inside, arms, CX }) => arms.map((a) => inside(a, L("M80 290H220M80 302H220M80 314H220M80 326H220M80 338H220", 1.4, "#7f9fc0") + L("M92 270V350M101 270V350M199 270V350M208 270V350", 1.4, "#7f9fc0"))).join("") + both("M89 334L109 333", (d) => L(d, 2.4), CX),
		torso: ({ P, L, F, vol, inside, both, T, bust, CX, base }) =>
			both("M108 281Q97 285 100 298Q94 308 100 317Q95 327 100 336Q96 348 108 356L120 356L120 281Z", (d) => P(d, base, 4.4, 1.2), CX)
			+ vol(T, base, SHADE).replace(/<path d="[^"]*" fill="none" stroke-width="4.4"\/>$/, "")
			+ inside("M90 255H210V356Q150 362 90 356Z", [298, 317, 336].map((y) => L(`M99 ${y}Q124 ${y + 6} 150 ${y + 2}Q176 ${y + 6} 201 ${y}`, 3) + L(`M106 ${y + 7}Q122 ${y + 11} 138 ${y + 9}`, 2.6, light(base, 0.36))).join("") + L("M112 281Q124 286 138 284", 2.6, light(base, 0.36))) + bust
			+ L("M104 355Q150 361 196 355", 4.4) + L("M150 284V357", 6) + `<path d="M150 284V356" fill="none" stroke="${GOLD}" stroke-width="2.4" stroke-dasharray="2.500 2.500"/>`
			+ P("M135 254L125 262L133 280L150 270L167 280L175 262L165 254Q150 266 135 254Z", "#dbe7f2", 3.4, 0.4)
			+ both("M127 259Q117 264 114 274Q130 290 148 286L148 278Q132 274 127 259Z", (d) => P(d, light(base, 0.14), 3.6, 0.8), CX)
			+ P("M166 303L188 302L188 312L166 313Z", BONE, 2.6, 0.4) + F("M169 309L174 305L178 308L185 304V310L169 311Z", "#2f7d4a"),
	},
	/* Nivel 26, Influyente: americana y cuello alto, como quien presenta un teléfono */
	cuelloalto: {
		torso: ({ P, L, vol, both, T, bust, CX, base }) =>
			vol(T, base, "M160 250H210V370H172Z") + bust + P("M130 260Q150 256 170 260L163 357L139 357Z", NIGHT, 3.4, 0) + L("M150 292Q149 320 150 352M143 300Q141 326 142 350", 1.8, light(NIGHT, 0.24))
			+ both("M129 259L112 277L123 291L116 297L140 350L139 292Z", (d) => P(d, light(base, 0.14), 3.6, 0.8), CX)
			+ P("M133 249Q150 258 167 249L171 268Q150 283 129 268Z", light(NIGHT, 0.08), 3.8, 0.8) + L("M138 257L137 271M146 260L145 275M154 260L155 275M162 257L163 271", 1.8, light(NIGHT, 0.26))
			+ disc(176, 300, 4, GOLD, 2.2) + L("M112 333L126 335", 2.8),
		cuffs: ({ P, both, CX }) => both("M90 340L108 339L108 346L90 347Z", (d) => P(d, NIGHT, 3, 0.4), CX),
	},
	/* Nivel 31, Imponente: cruzado de espiga y botones dorados */
	diplomatico: {
		sleeve: (base) => dark(base, 0.42),
		legs: "suit",
		cuffs: (b) => b.arms.map((a) => b.inside(a, herringbone(b.base)) + outline(a)).join("") + shirtCuffs(b),
		torso: ({ P, L, vol, inside, both, T, bust, CX, base, collar, knot }) => {
			const cloth = dark(base, 0.42);
			return vol(T, cloth, "M160 250H210V370H172Z") + inside(T, herringbone(base)) + bust
				+ P("M131 260Q150 256 169 260L153 316Z", BONE, 3.4, 0) + inside("M131 260Q150 256 169 260L153 316Z", knot) + L("M166 312Q152 330 151 357", 3)
				+ both("M130 258L116 270L110 283L125 288L153 322L135 284Z", (d) => P(d, dark(base, 0.24), 3.8, 0.8), CX) + collar
				+ [[137, 330], [165, 329], [137, 345], [165, 344]].map(([x, y]) => disc(x, y, 3.5, GOLD, 2)).join("")
				+ P("M170 306L173 294L179 302L184 293L190 305Z", "#c8281f", 2.8, 0.5) + L("M168 307L192 306", 3) + outline(T);
		},
	},
	/* Nivel 36, Imprescindible: esmoquin para la gala de los accionistas */
	esmoquin: {
		sleeve: () => NIGHT,
		legs: NIGHT,
		cuffs: (b) => shirtCuffs(b) + b.both("M104 342L104 342", (d) => b.L(d, 4.6, GOLD), b.CX),
		torso: ({ P, L, F, vol, both, T, bust, CX, base }) =>
			vol(T, NIGHT, "M160 250H210V370H172Z") + bust + P("M129 259Q150 255 171 259L158 340L143 340Z", "#fffdf4", 3.4, 0) + L("M141 290L145 334M160 290L156 334M137 288L142 326M164 288L159 326", 1.6, "#b8b2a4")
			+ [300, 313, 326].map((y) => disc(150.5, y, 2.2, INK, 0)).join("") + P("M138 337Q150 341 163 337L164 356Q150 359 137 356Z", base, 3.2, 0) + L("M139 343Q150 347 163 343M139 349Q150 353 163 349", 1.6)
			+ both("M130 257Q109 272 110 291Q118 320 143 343Q138 312 137 288Z", (d) => P(d, base, 3.8, 0.8) + L("M124 272Q117 282 119 292Q124 310 133 322", 2.2, light(base, 0.4)), CX)
			+ both("M150 268L133 258L128 268L140 280Z", (d) => P(d, "#fffdf4", 3.2, 0.6), CX)
			+ both("M150 276Q140 263 129 267Q126 277 130 288Q141 290 150 280Z", (d) => P(d, base, 3.6, 0.8), CX) + P("M145 271L155 271L155 285L145 285Z", light(base, 0.16), 3.2, 0.6)
			+ [0, 90, 180, 270].map((a) => `<ellipse cx="178" cy="290" rx="4.500" ry="4.500" transform="rotate(${a} 178 295)" fill="#e8251a" stroke-width="1.8"/>`).join("") + F("M176 293H180V297H176Z", "#ffb0a6") + L("M178 301L177 309", 2.6, "#2f7d4a"),
	},
	/* Nivel 41, Intocable: abrigo de pieles y cadenas de oro */
	pieles: {
		sleeve: () => "#7d4a2a",
		cuffs: ({ P, L, both, inside, arms, CX }) =>
			arms.map((a) => inside(a, L("M94 288L97 295M103 284L105 292M92 303L95 310M101 300L104 308M97 316L99 322M206 288L203 295M197 284L195 292M208 303L205 310M199 300L196 308M203 316L201 322", 2.2, "#b9814f"))).join("")
			+ both("M82 327L88 322L95 326L102 321L108 325L115 323L115 333L118 341L111 343L107 350L100 346L93 351L88 346L81 347L82 338L78 332Z", (d) => P(d, "#efe0c4", 3.8, 1), CX) + both("M90 331L92 338M99 330L100 338M107 331L107 338", (d) => L(d, 2, "#b79d74"), CX),
		torso: ({ P, L, vol, both, T, bust, CX, base, skin }) =>
			vol(T, base, SHADE) + bust + P("M133 261Q150 268 167 261L151 304Z", skin, 3.4, 0) + L("M151 304V356", 2.6)
			+ both("M126 262L110 270L104 282L107 292L101 302L105 313L98 324L103 334L95 346L100 356L94 370L103 369L108 378L116 371L124 379L131 372L139 376L139 330L136 296Z", (d) => P(d, "#7d4a2a", 4.4, 1.2), CX)
			+ both("M112 316L114 324M122 324L124 332M108 334L110 342M119 343L121 351M130 338L131 346M109 354L111 362M121 360L122 367M131 356L132 364", (d) => L(d, 2.2, "#b9814f"), CX)
			+ both("M136 252L124 251L117 258L106 260L104 270L95 277L101 286L98 297L108 300L111 310L121 309L127 318L135 313L143 318L143 306L147 298L139 288L141 276L134 268Z", (d) => P(d, "#efe0c4", 4.2, 1.2), CX)
			+ both("M118 268L121 275M109 278L113 284M121 285L124 293M112 292L116 298M127 298L130 306M128 272L130 279M134 302L136 308", (d) => L(d, 2, "#b79d74"), CX)
			+ both("M139 276Q142 296 150 304", (d) => L(d, 7) + `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="3.6" stroke-dasharray="4 1.500"/>`, CX) + disc(150, 314, 10.500, GOLD, 3.4) + L("M154 309Q147 306 146 311Q147 314 150 314Q155 315 154 318Q151 322 146 319M150 305V323", 2.4),
	},
	/* Nivel 46, Prejubilable: ya viene a trabajar en batín */
	batin: {
		legs: "none",
		feet: ({ P, L, both, skin, base, bust, CX }) =>
			both("M119 350L122 390L139 390L142 350Z", (d) => P(d, skin, 4), CX) + (bust ? "" : both("M127 374L129 378M134 371L135 375", (d) => L(d, 1.8), CX))
			+ both("M96 401Q94 388 108 385Q124 381 146 386L146 401Z", (d) => P(d, dark(base, 0.3), 4, 1), CX) + both("M99 385Q103 377 109 381Q117 378 118 386Q121 393 113 394Q105 398 102 392Q96 391 99 385Z", (d) => P(d, BONE, 3, 0.6), CX),
		cuffs: ({ P, both, base, CX }) => both("M84 325L112 324L110 346L87 348Z", (d) => P(d, dark(base, 0.38), 3.8, 0.8), CX) + both("M86 331L111 330", (d) => `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="2.4"/>`, CX),
		torso: ({ P, L, vol, inside, both, T, bust, CX, base, skin }) => {
			const skirt = "M107 332L100 362Q150 372 200 362L193 332Z", satin = dark(base, 0.38);
			const dots = [[112, 304], [126, 318], [174, 318], [188, 304], [110, 322], [190, 322]].map(([x, y]) => disc(x, y, 2, GOLD, 0)).join("");
			return vol(T, base, SHADE) + dots + bust + P("M132 259Q150 266 168 259L152 322Z", skin, 3.4, 0) + (bust ? "" : L("M146 290q3 3 1 6M155 286q-3 3 0 6M150 300q2 3 0 5", 1.6))
				+ vol(skirt, base, "M170 325H215V390H180Z") + inside(skirt, [[111, 353], [125, 358], [175, 358], [189, 353]].map(([x, y]) => disc(x, y, 2, GOLD, 0)).join("")) + L("M154 344Q158 356 157 366", 3)
				+ both("M131 256Q108 268 109 288Q118 316 152 336Q138 312 139 286Z", (d) => P(d, satin, 3.8, 0.8), CX) + both("M125 268Q116 277 118 289Q125 307 140 319", (d) => L(d, 2.2, GOLD), CX)
				+ P("M105 328Q150 337 195 328L196 342Q150 351 104 342Z", GOLD, 3.8, 0.8) + P("M142 340L135 361L146 364L151 342Z", GOLD, 3.4, 0.8) + P("M150 340L156 359L167 356L158 338Z", GOLD, 3.4, 0.8) + L("M137 357L146 360M155 354L164 351", 2) + P("M140 329L157 329L158 346L141 347Z", light(GOLD, 0.24), 3.4, 0.6);
		},
	},
} satisfies Record<string, Outfit>;

export type CoinOutfit = keyof typeof WARDROBE;
/** El traje, si es de los de monedas */
export const coinOutfit = (outfit: string) => (WARDROBE as Record<string, Outfit>)[outfit] as Outfit | undefined;

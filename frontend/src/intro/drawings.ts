// src/intro/drawings.ts
// Dibujos de la animación de inicio: el reparto, lo que agarran y lo que sale volando.
// Las personas se dibujan con las mismas piezas que el editor de personaje.

import { drawCharacter, faceView } from "../components/character/draw";
import type { CharacterLook, Mood } from "../components/character/pieces";
import { layer, rnd, svg, TAU } from "./stage";

const base = { facial: "nada", glasses: "nada", hat: "nada", mood: "enfadado", gender: "hombre", frame: "base", backdrop: "liso" } as const;
export const CAST: CharacterLook[] = [
	{ ...base, head: "cuadrada", skin: "#d99a86", hair: "pompadour", tint: "#211814", facial: "barba", outfit: "traje", color: "#33405e" },
	{ ...base, head: "larga", skin: "#86a69c", hair: "corto", tint: "#5b3a22", glasses: "pasta", outfit: "camisa", color: "#5c7a3f" },
	{ ...base, head: "ancha", skin: "#c98a5a", hair: "calva", tint: "#211814", facial: "bigote", outfit: "chaleco", color: "#c0562c" },
	{ ...base, gender: "mujer", head: "pera", skin: "#8a5a3c", hair: "rizado", tint: "#211814", outfit: "traje", color: "#6a4c86" },
	{ ...base, head: "pera", skin: "#f0c9a8", hair: "corto", tint: "#b3421f", hat: "gorra", outfit: "sudadera", color: "#4b4b50" },
	{ ...base, gender: "mujer", head: "larga", skin: "#e2c25a", hair: "rizos", tint: "#e2c274", outfit: "sudadera", color: "#2f6b63", mood: "tonto" },
];

export const face = (look: CharacterLook, mood: Mood) => svg(faceView(look), drawCharacter({ ...look, mood }));

const SHOES = [0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a} 150 374) translate(150 340)" d="M-14-6L4-8Q20-4 20 6L-14 6Z" fill="#2a2320" stroke-width="4"/>`).join("");
/** Persona de cuerpo entero. run(giro) cambia las piernas por la rueda de zapatos de los dibujos animados */
export function person(parent: Element, look: CharacterLook, height: number, mood: Mood = look.mood) {
	const wheel = `<g data-wheel style="display:none"><circle cx="150" cy="374" r="34" fill="#efe5cd" opacity=".75" stroke-width="3" stroke-dasharray="22 14"/><g>${SHOES}</g></g>`;
	const body = layer(parent, svg("4 -22 292 430", drawCharacter({ ...look, mood }) + wheel), height * 0.679, height, 0.5, 0.98);
	const legs = body.el.querySelector<SVGGElement>("[data-legs]")!;
	const shoes = body.el.querySelector<SVGGElement>("[data-wheel]")!;
	return {
		...body,
		run(turn: number) {
			legs.style.display = "none";
			shoes.style.display = "";
			shoes.lastElementChild!.setAttribute("transform", `rotate(${turn} 150 374)`);
		},
	};
}

/** Dibujo que asoma de la nube, con su caja */
export type Limb = [art: string, viewBox: string];

const SLEEVE = (c: string, skin: string) => `<path d="M0 27L106 21L108 70L0 66Z" fill="${c}"/><path d="M102 17L123 16L125 74L104 74Z" fill="#fbf6e6"/><path d="M122 22Q140 8 166 14L172 78Q146 84 123 71Z" fill="${skin}"/>`;
const ARM = "-6 0 210 92";
export const bareArm = ({ color, skin }: CharacterLook): Limb => [svg(ARM, `<path d="M0 27L106 21L108 70L0 66Z" fill="${color}"/><path d="M102 17L123 16L125 74L104 74Z" fill="#fbf6e6"/><path d="M122 22Q150 6 176 16Q198 24 196 47Q194 74 172 78Q146 84 123 71Z" fill="${skin}"/><path d="M195 36H170M196 50H169M191 64H170M128 27Q152 30 158 46" stroke-width="4"/>`), ARM];

const LEG = "-6 0 190 110";
export const leg: Limb = [svg(LEG, '<path d="M0 30L98 26L100 74L0 74Z" fill="#39435c"/><path d="M96 31L116 31L116 69L97 69Z" fill="#fbf6e6"/><path d="M114 24L136 16Q146 9 158 12Q170 44 164 92Q160 104 146 100Q136 96 137 76L114 76Z" fill="#2a2320"/><path d="M158 12Q172 50 164 92" stroke="#fbf6e6" stroke-width="3"/>'), LEG];

const TOOLS = {
	grapadora: ["-6 -20 350 130", '<path d="M136 90Q230 74 334 90L332 104H136Z" fill="#33424d"/><path d="M140 62H326V76H140Z" fill="#d6dedc"/><path d="M134 62Q126 8 172 8L318 30Q336 36 330 62Z" fill="#c8281f"/><path d="M206 24L300 38" stroke="#ff8d80" stroke-width="6"/><path d="M340 74V88M340 74H330" stroke-width="4"/>'],
	motosierra: ["-6 -62 480 180", '<path d="M262 22H438Q466 41 438 60H262Z" fill="#d6dedc"/><path d="M262 22H438Q466 41 438 60H262" stroke-width="13" stroke-dasharray="9 9" stroke-linecap="butt"/><path d="M280 41H420" stroke="#8f9c9a"/><path d="M196-6Q196-48 238-50Q266-48 262-4" stroke-width="15"/><path d="M196-6Q196-48 238-50Q266-48 262-4" stroke="#4b4b50" stroke-width="5"/><path d="M180-8H262Q276-6 276 10V72Q274 88 258 88H180Z" fill="#f26a1b"/><path d="M200 10H252V36H200Z" fill="#14100f"/><path d="M200 54H252M200 68H252" stroke-width="4"/><path d="M184 0H156Q142 2 142 18V66Q142 82 156 82H184" stroke-width="17"/><path d="M184 0H156Q142 2 142 18V66Q142 82 156 82H184" stroke="#4b4b50" stroke-width="7"/>'],
	mazo: ["-6 -120 270 240", '<path d="M159-50H177V112H159Z" fill="#c39a72"/><path d="M100-114H236V-46H100Z" fill="#a8683a"/><path d="M100-114H122V-46H100ZM214-114H236V-46H214Z" fill="#8b5a34"/>'],
	sarten: ["-6 -30 400 150", '<path d="M150 34H262V56H150Z" fill="#33424d"/><ellipse cx="318" cy="45" rx="66" ry="60" fill="#33424d"/><ellipse cx="318" cy="45" rx="48" ry="43" fill="#4d6470" stroke-width="3"/><path d="M288 44Q290 22 316 26Q346 20 346 46Q340 68 314 64Q290 66 288 44Z" fill="#fffdf6" stroke-width="3"/><circle cx="318" cy="45" r="11" fill="#f6c62f" stroke-width="3"/>'],
} as const;
/** Un brazo que agarra algo: manga, palma, el objeto y los dedos por encima */
export function holding(tool: keyof typeof TOOLS, { color, skin }: CharacterLook): Limb {
	const [viewBox, art] = TOOLS[tool];
	const fingers = [0, 1, 2, 3]
		.map((i) => `<rect x="${i === 3 ? 143 : 146}" y="${12 + i * 16}" width="${44 - i * 2}" height="18" rx="9" fill="${skin}" stroke-width="4"/>`)
		.join("");
	return [svg(viewBox, SLEEVE(color, skin) + art + fingers), viewBox];
}

const GLOVE = "-4 -4 350 134";
export const glove: Limb = [svg(GLOVE, '<path d="M0 62L22 34L46 92L70 34L94 92L118 34L142 92L166 34L190 62" stroke-width="17"/><path d="M0 62L22 34L46 92L70 34L94 92L118 34L142 92L166 34L190 62" stroke="#d6dedc" stroke-width="7"/><path d="M214 26Q226 2 276 4Q338 8 340 64Q338 120 278 122Q226 122 212 98Z" fill="#c8281f"/><path d="M232 28Q262 14 288 34Q300 52 280 62Q258 66 244 54" fill="#c8281f"/><path d="M188 24H216V102H188Z" fill="#fffdf6"/><path d="M306 28Q322 42 322 62" stroke="#ff8d80" stroke-width="7"/>'), GLOVE];

/** Lo que sale volando */
export const PROPS = {
	taza: svg("0 0 100 100", '<path d="M70 38Q96 36 92 58Q90 74 68 72" stroke-width="12"/><path d="M70 38Q96 36 92 58Q90 74 68 72" stroke="#fffdf6" stroke-width="4"/><path d="M14 24H74L69 86Q44 94 20 86Z" fill="#fffdf6"/><path d="M14 24H74L72 44H16Z" fill="#c8281f"/>'),
	grapa: svg("0 0 130 90", '<path d="M8 74H122V84H8Z" fill="#4b4b50"/><path d="M14 58Q12 26 44 28L120 44L118 60Z" fill="#c8281f"/><path d="M20 62H118V72H20Z" fill="#d6dedc"/>'),
	folio: svg("0 0 90 110", '<path d="M10 8L80 4L84 100L14 106Z" fill="#fffdf6"/><path d="M22 28L70 25M23 44L71 41M24 60L72 57M25 76L52 74" stroke-width="4" stroke="#7d8a90"/>'),
	telefono: svg("0 0 130 70", '<path d="M8 28Q8 8 34 8H96Q122 8 122 28L120 48H92L88 30H42L38 48H10Z" fill="#33424d"/>'),
	corbata: svg("0 0 60 130", '<path d="M18 6H42L38 26H22Z" fill="#ffd935"/><path d="M22 26H38L52 100L30 124L8 100Z" fill="#ffd935"/>'),
	platano: svg("0 0 110 100", '<path d="M18 14L34 10Q40 62 100 66L104 78Q70 100 38 78Q10 56 18 14Z" fill="#f6c62f"/><path d="M28 28Q38 70 92 74" stroke="#b98a10" stroke-width="4"/><path d="M16 14L20 2L34 2L34 12Z" fill="#7a4726"/>'),
	pato: svg("0 0 120 110", '<path d="M14 62Q30 72 46 58Q34 44 40 26Q50 4 74 10Q96 18 90 44Q112 58 104 82Q94 104 60 102Q18 100 14 62Z" fill="#ffd935"/><path d="M88 26L114 30L108 44L88 42Z" fill="#f26a1b"/><circle cx="72" cy="28" r="6" fill="#14100f"/><path d="M48 72Q66 90 84 70"/>'),
	pez: svg("0 0 140 80", '<path d="M100 40L134 12L128 40L134 68Z" fill="#3f8a8f"/><path d="M6 42Q30 6 74 12Q104 20 108 40Q104 62 74 70Q30 74 6 42Z" fill="#7cc3c2"/><circle cx="34" cy="34" r="9" fill="#fffdf4" stroke-width="4"/><circle cx="34" cy="34" r="2" fill="#14100f"/><path d="M8 46L24 50M56 18Q68 40 56 64M76 30L90 34M76 48L90 46" stroke-width="4"/>'),
	teclado: svg("0 0 170 80", '<path d="M6 12L160 4L164 66L10 74Z" fill="#d6dedc"/><path d="M20 26L150 19M21 41L151 34M24 58L48 57M60 56L118 53M130 52L152 51" stroke-width="10" stroke-dasharray="7 13"/>'),
	cactus: svg("0 0 110 140", '<path d="M42 96V60H26Q10 58 12 34Q22 26 28 36V44H42V22Q54 2 68 22V56H82V40Q92 30 98 42Q100 68 84 72H68V96Z" fill="#5c7a3f"/><path d="M55 26V84M50 36L44 34M62 50L68 48" stroke-width="3"/><path d="M26 94H86L78 134H34Z" fill="#c0562c"/>'),
	rosquilla: svg("0 0 110 110", '<circle cx="55" cy="55" r="48" fill="#d9a05c"/><path d="M55 12Q96 14 96 54Q92 70 82 74Q76 96 54 94Q34 98 26 78Q12 70 14 50Q18 14 55 12Z" fill="#e8447a" stroke-width="3"/><circle cx="55" cy="55" r="16" fill="#8b5a34"/><path d="M34 34L42 30M70 26L76 32M82 52L80 60M30 62L34 70M62 82L70 80" stroke="#fffdf4" stroke-width="5"/>'),
	bomba: svg("0 0 120 130", '<path d="M76 30Q86 6 106 14" stroke-width="7"/><path d="M106 2V26M94 8L118 22M118 6L96 22" stroke="#f26a1b" stroke-width="5"/><circle cx="54" cy="78" r="46" fill="#33424d"/><path d="M62 26L86 36L78 52L54 42Z" fill="#4d6470"/><path d="M26 66Q32 48 48 46" stroke="#fffdf4" stroke-width="7"/>'),
	silla: svg("0 0 130 160", '<path d="M26 8H86L92 76H30Z" fill="#c8281f"/><path d="M22 78H112V96H22Z" fill="#a81f19"/><path d="M66 98V128M66 128L24 144M66 128L108 144M66 128V148" stroke-width="9"/><circle cx="22" cy="148" r="7" fill="#4b4b50"/><circle cx="110" cy="148" r="7" fill="#4b4b50"/><circle cx="66" cy="152" r="6" fill="#4b4b50"/>'),
	desatascador: svg("0 0 100 170", '<path d="M43 6H57V100H43Z" fill="#c39a72"/><path d="M50 92Q84 98 88 132L94 150H6L12 132Q16 98 50 92Z" fill="#c8281f"/>'),
	pollo: svg("0 0 110 160", '<path d="M40 40Q28 20 44 10L52 18L60 6L68 18Q82 26 74 44Q74 70 92 92Q100 122 72 128L74 152M60 128L52 152M60 128Q22 128 24 96Q40 70 40 40Z" fill="#ffd97a"/><path d="M42 12L50 2L58 10L66 2L70 16Z" fill="#c8281f"/><path d="M40 32L14 36L40 46Z" fill="#f26a1b"/><circle cx="54" cy="30" r="6" fill="#fffdf4" stroke-width="3"/><circle cx="53" cy="30" r="1.500" fill="#14100f"/><path d="M50 92Q62 108 80 98" stroke-width="4"/>'),
	reloj: svg("0 0 120 130", '<path d="M20 32Q8 8 36 10ZM100 32Q112 8 84 10Z" fill="#f6c62f"/><path d="M30 104L18 122M90 104L102 122" stroke-width="9"/><circle cx="60" cy="68" r="44" fill="#1f5a5e"/><circle cx="60" cy="68" r="32" fill="#fffdf4" stroke-width="4"/><path d="M60 68V46M60 68L76 76"/>'),
	billete: svg("0 0 140 80", '<path d="M6 16Q38 2 70 14Q102 26 134 12L132 62Q102 76 70 64Q38 52 8 66Z" fill="#8fc07a"/><circle cx="70" cy="39" r="15" fill="#d5ecc8" stroke-width="3"/><path d="M76 32Q64 28 64 36Q76 38 76 44Q72 50 63 46" stroke-width="3"/>'),
	zapato: svg("0 0 140 90", '<path d="M10 20L52 12Q62 36 96 42Q128 46 130 72H10Z" fill="#7a2f3a"/><path d="M8 70H132V82H8Z" fill="#2a2320"/><path d="M58 28L72 20M70 36L82 28" stroke="#fffdf4"/>'),
	calavera: svg("0 0 110 120", '<path d="M10 50Q10 8 55 8Q100 8 100 50Q100 74 82 80V106H28V80Q10 74 10 50Z" fill="#fbf6e6"/><path d="M24 50Q36 38 48 52Q44 70 30 66ZM86 50Q74 38 62 52Q66 70 80 66ZM55 68L48 80H62Z" fill="#14100f" stroke-width="3"/><path d="M42 92V106M55 92V106M68 92V106" stroke-width="4"/>'),
};

export const STAR = svg("0 0 60 60", '<path d="M30 4L37 22L56 23L41 35L46 54L30 43L14 54L19 35L4 23L23 22Z" fill="#f6c62f" stroke-width="4"/>');

/** Onomatopeya dentro de un estallido */
export function burst(text: string, color: string, n = 13) {
	const pts = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU, r = i % 2 ? 0.68 : 0.9 + 0.1 * rnd(i, 3); return `${(150 + Math.cos(a) * 146 * r).toFixed(1)},${(100 + Math.sin(a) * 96 * r).toFixed(1)}`; }).join(" ");
	return svg("0 0 300 200", `<polygon points="${pts}" fill="${color}" stroke-width="6"/><text x="150" y="124" text-anchor="middle" font-family="'Londrina Solid', Impact, sans-serif" font-weight="900" font-size="72" fill="#fffdf6" stroke-width="12" paint-order="stroke">${text}</text>`);
}

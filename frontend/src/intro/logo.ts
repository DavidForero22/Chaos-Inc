// src/intro/logo.ts
// La C del logotipo dentro de la animación de inicio: es la C del título, le arde la mecha,
// explota y vuela chamuscada hasta su sitio en el menú.

import { LETTER, LETTER_CENTER, SHORT_FUSE, SPARK } from "../components/ui/logoPaths";
import { clamp, key, layer, rnd, svg, TAU } from "./stage";

const FUSE = "M42 17C42 3 52-5 63 0S82 9 90-4";
/** Lado de la caja del dibujo */
export const BOX = 340;

/** Dónde aterriza, en medidas de la escena. menu: en móvil no hay C a la vista y se convierte en las tres rayas */
export type Landing = { x: number; y: number; box: number; menu: boolean };

const star = (n: number, out: number, inner: number) =>
	Array.from({ length: n * 2 }, (_, i) => {
		const a = (i / (n * 2)) * TAU, r = i % 2 ? inner : out * (0.9 + 0.2 * rnd(i));
		return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
	}).join(" ");

export type LogoLetter = ReturnType<typeof logoLetter>;
export function logoLetter(parent: Element) {
	const art = `<g stroke-width="7"><path d="${FUSE}" pathLength="100"/><path d="${FUSE}" pathLength="100" stroke="#d9b27a" stroke-width="2.6"/></g>
		<path d="${LETTER}" fill="#14100f" stroke-width="8" transform="translate(1 1.5)"/><path d="${LETTER}" fill="#fffdf4" stroke-width="3"/>
		<g><path d="${SHORT_FUSE}" stroke-width="4.5"/><path d="${SPARK}" fill="#ff7a1c" stroke-width="2.5"/></g>
		<g><path d="${LETTER}" fill="#4a4643" stroke-width="3"/><path d="M12 31l7 4-5 5 8 5M29 14l-2 6 6 4" stroke-width="2.5"/></g>
		<g><polygon points="${star(7, 11, 5)}" fill="#ff7a1c" stroke-width="2.5"/><polygon points="${star(7, 6, 3)}" fill="#ffe36b" stroke="none"/></g>`;
	const box = layer(parent, svg("0 0 64 64", art), BOX, BOX, LETTER_CENTER.x / 64, LETTER_CENTER.y / 64);
	const [fuse, , , short, soot, spark] = [...box.el.firstElementChild!.children] as SVGGElement[];
	const line = fuse.firstElementChild as SVGPathElement;

	return {
		...box,
		/** Encendida: len es la mecha que queda y lit el tamaño de la chispa, de 0 a 1 */
		burn(len: number, lit: number, t: number) {
			short.style.display = soot.style.display = "none";
			fuse.style.display = len > 0.02 ? "" : "none";
			for (const path of fuse.children) path.setAttribute("stroke-dasharray", `${len * 100} 300`);
			const tip = line.getPointAtLength(line.getTotalLength() * len);
			spark.style.display = lit > 0 ? "" : "none";
			spark.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${t * 400}) scale(${lit * (1 + 0.18 * Math.sin(t * 50))})`);
		},
		/** Chamuscada: soot va de 1 a 0 según se sacude el hollín; limpia ya es el logotipo del menú */
		scorch(amount: number) {
			fuse.style.display = spark.style.display = "none";
			short.style.display = amount < 1 ? "" : "none";
			soot.style.display = amount > 0 ? "" : "none";
			soot.style.opacity = String(amount);
		},
		/** Vuelo en arco desde (x, y) hasta el menú; u llega a 1 al tocar y después bota aplastada */
		fly(u: number, x: number, y: number, scale: number, turn: number, to: Landing) {
			const e = key(u, [0, 0], [1, 1]), end = to.box / BOX, rest = clamp((u - 1) / 0.35);
			const squash = Math.sin(rest * Math.PI * 3) * (1 - rest) * 0.45;
			const s = scale * (end / scale) ** e * (to.menu ? key(u, [1.2, 1], [1.35, 0, "in"]) : 1);
			box.put(x + (to.x - x) * e, y + (to.y - y) * e - Math.sin(e * Math.PI) * 70, turn * (1 - e), s * (1 + squash), s * (1 - squash));
		},
	};
}

/** El fogonazo de la C. Dura lo justo para que lo tape el humo */
export function flash(parent: Element) {
	const burst = `<polygon points="${star(14, 100, 62)}" fill="#ff7a1c"/><polygon points="${star(14, 74, 42)}" fill="#ffdf4a" stroke="none"/><polygon points="${star(12, 44, 26)}" fill="#fffdf4" stroke="none"/>`;
	const box = layer(parent, svg("-110 -110 220 220", burst), 300, 300);
	return (u: number, x: number, y: number) => box.put(x, y, u * 40, u < 0 || u > 0.8 ? 0 : key(u, [0, 0.2], [0.16, 4.4, "out"], [0.68, 5.2], [0.8, 5.4]));
}

/** El sitio de la C en la página, en píxeles de pantalla; null si no está a la vista */
export function findLanding(): Landing | null {
	for (const icon of document.querySelectorAll<SVGElement>("[data-intro-logo]")) {
		const { left, top, width, height, bottom } = icon.getBoundingClientRect();
		if (!width || bottom < 0 || top > innerHeight) continue;
		if (icon.dataset.introLogo === "menu") return { x: left + width / 2, y: top + height / 2, box: 30, menu: true };
		// La caja de LogoMark es «2 0 62 66»
		const k = Math.min(width / 62, height / 66);
		return { x: left + width / 2 + (LETTER_CENTER.x - 33) * k, y: top + height / 2 + (LETTER_CENTER.y - 33) * k, box: 64 * k, menu: false };
	}
	return null;
}

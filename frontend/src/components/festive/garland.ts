// src/components/festive/garland.ts
// Guirnalda del borde de la carpeta. Se dibuja al ancho exacto para no deformar los adornos.

import type { Festivity } from "../../utils/festivities";
import { INK, place, ring } from "./shapes";

const LANTERN = `<path d="M0 0V5M0 31V36" fill="none"/><path d="M-3 36V44M0 36V46M3 36V44" stroke="#c9971f" stroke-width="2"/><path d="M-9 5H9V9H-9zM-9 28H9V32H-9z" fill="#f0c040"/><path d="M-9 9H9C22 12 22 25 9 28H-9C-22 25 -22 12 -9 9z" fill="#d3261d"/><path d="M-6 9C-11 14 -11 23 -6 28M6 9C11 14 11 23 6 28M0 9V28" fill="none" stroke="#7d120d" stroke-width="1.8"/>`;
const COIN = `<path d="M0 0V6" fill="none"/><g transform="translate(0 17) scale(.92)"><circle r="12" fill="#f0c040"/><path d="M-4 -4H4V4H-4z" fill="#a97a12"/></g>`;
const CLIP = `<path d="M-3 9V-3a3.5 3.5 0 0 1 7 0V8a2.2 2.2 0 0 1 -4.5 0V-1" fill="none" stroke="#5f6a72" stroke-width="2" transform="translate(0 2) scale(.8)"/>`;
const BAT = `<path d="M0 -5L4 -11L6 -5C14 -14 26 -13 34 -4C27 -4 24 0 23 6C18 1 13 3 10 9C7 5 3 6 0 12C-3 6 -7 5 -10 9C-13 3 -18 1 -23 6C-24 0 -27 -4 -34 -4C-26 -13 -14 -14 -6 -5L-4 -11z" fill="#2b2333"/><g fill="#ffd23e" stroke="none"><circle cx="-3" cy="-1" r="1.6"/><circle cx="3" cy="-1" r="1.6"/></g>`;

const EGG = "M0 -20C10 -20 16 -4 16 5C16 15 9 20 0 20C-9 20 -16 15 -16 5C-16 -4 -10 -20 0 -20z";
const EGG_COLORS = [["#f7b7c9", "#c4467a"], ["#a8dcea", "#1f7f96"], ["#ffe27a", "#d9822b"], ["#c9b3ee", "#6a45b0"], ["#b6e2a1", "#4b8f35"]];
const eggPattern = (color: string) => [
	`<path d="M-15 0L-9 -6L-3 0L3 -6L9 0L15 -5M-15 9L-9 4L-3 9L3 4L9 9L14 5" fill="none" stroke="${color}" stroke-width="4"/>`,
	`<g fill="${color}" stroke="none"><circle cx="-5" cy="-8" r="3"/><circle cx="6" cy="-3" r="3.5"/><circle cx="-7" cy="5" r="3.5"/><circle cx="4" cy="11" r="3"/></g>`,
	`<path d="M-13 -4H13M-15.5 5H15.5" stroke="${color}" stroke-width="5" fill="none"/>`,
];

const BULBS = ["#e23a2e", "#ffd23e", "#3fae5a", "#3c8fd9", "#ff8a3a"];

/** Adorno número i de cada fiesta: cuelga de (0,0) hacia abajo */
const HANGING: Record<Festivity, (i: number) => string> = {
	chinese: (i) => (i % 2 ? COIN : LANTERN),
	// Entre los tréboles de tres hojas hay uno dorado de cuatro
	patrick: (i) => {
		const lucky = i === 7;
		const color = lucky ? "#f0c040" : i % 2 ? "#4f9b3a" : "#7fbf4d";
		const leaves = ring(lucky ? 4 : 3, `<path d="M0 2C-5 -4 -15 -8 -11 -16C-8 -21 -2 -19 0 -14C2 -19 8 -21 11 -16C15 -8 5 -4 0 2z" fill="${color}"/>`, lucky ? 45 : 0);
		return place(0, 20, 0.8, ((i % 3) - 1) * 10, `<path d="M0 4Q2 18 9 24" fill="none" stroke-width="4"/>${leaves}`) + CLIP;
	},
	easter: (i) => {
		const [base, color] = EGG_COLORS[i % 5];
		return `<path d="M0 0V4" fill="none"/>${place(0, 20, 0.8, 0, `<path d="${EGG}" fill="${base}"/>${eggPattern(color)[i % 3]}<path d="${EGG}" fill="none"/>`)}`;
	},
	halloween: (i) => {
		if (i % 2) return place(0, 14, 0.8, ((i % 4) - 2) * 5, BAT);
		if (i % 4) return `<path d="M-16 0H16L0 32z" fill="#7a4fa0"/>`;
		return `<path d="M-16 0H16L0 32z" fill="#ef7d1a"/><path d="M-7 6l4 5h-7zM7 6l3 5h-7zM-6 15H6L0 21z" fill="${INK}" stroke-width="1"/>`;
	},
	christmas: (i) => {
		const color = BULBS[i % 5];
		return `<circle cy="16" r="19" fill="${color}" stroke="none" data-glow="${i % 4}"/><path d="M-5 0H5V8H-5z" fill="#23562f"/><path d="M-5 8H5C12 14 9 25 0 31C-9 25 -12 14 -5 8z" fill="${color}"/><path d="M-3 13Q-5 18 -3 22" stroke="#fff" fill="none" stroke-width="2.5"/>`;
	},
};

const STRING: Record<Festivity, string> = { chinese: "#8a1712", patrick: "#5f6a72", easter: "#8a7657", halloween: "#2b2333", christmas: "#23562f" };

/** Nieve apoyada en el canto de la carpeta */
function snow(width: number, scale: number) {
	const bumps = Math.round(width / (46 * scale));
	const step = width / bumps;
	let d = "M-6 6V-3Q0 -11 14 -9";
	for (let i = 1; i <= bumps; i++) d += `Q${(i - 0.5) * step} ${-12 - ((i * 7) % 5)} ${i * step} -8`;
	d += `Q${width + 8} -9 ${width + 6} 6`;
	for (let i = bumps; i > 0; i--) d += `Q${(i - 0.25) * step} ${(9 + ((i * 5) % 7)) * scale} ${(i - 0.5) * step} 3Q${(i - 0.75) * step} -1 ${(i - 1) * step} 5`;
	return `<path d="${d}z" fill="#fdfeff" stroke="#b8cbd8" stroke-width="1.5"/>`;
}

/** Cordel con ondas de unos 300 px y un adorno cada 52 */
export function garland(festivity: Festivity, width: number, scale: number) {
	const waves = Math.max(1, Math.round(width / (300 * scale)));
	const wave = width / waves;
	const sag = 13 * scale;
	const count = Math.round(width / (52 * scale));

	let string = "M0 0";
	for (let i = 0; i < waves; i++) string += `Q${(i + 0.5) * wave} ${sag * 2} ${(i + 1) * wave} 0`;

	const items = Array.from({ length: count }, (_, i) => {
		const x = ((i + 0.5) * width) / count;
		const t = (x % wave) / wave;
		return `<g transform="translate(${x.toFixed(1)} ${(4 * sag * t * (1 - t)).toFixed(1)}) scale(${scale})"><g data-swing="${i}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${HANGING[festivity](i)}</g></g>`;
	});

	return `${festivity === "christmas" ? snow(width, scale) : ""}<path d="${string}" fill="none" stroke="${STRING[festivity]}" stroke-width="${3 * scale + 0.5}"/>${items.join("")}`;
}

/** Telaraña de la esquina derecha en Halloween: cabe en el margen, sin pisar el contenido */
export const COBWEB = `<g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity=".7"><path d="M0 0L-150 14M0 0L-128 62M0 0L-78 112M0 0L-22 142"/><path d="M-38 3Q-34 14 -34 16Q-24 20 -21 30Q-10 30 -6 37M-76 7Q-66 24 -67 32Q-46 40 -41 60Q-20 62 -12 76M-116 11Q-100 36 -102 49Q-72 62 -63 90Q-32 92 -18 114"/></g><g data-spider stroke="${INK}" stroke-width="2.4" stroke-linecap="round"><path d="M-70 40V128" stroke-width="1.5"/><g transform="translate(-70 136)"><path d="M-7 -2L-19 -10L-24 0M-8 2L-22 2L-25 12M-6 6L-16 12L-16 20M7 -2L19 -10L24 0M8 2L22 2L25 12M6 6L16 12L16 20" fill="none"/><circle r="10" fill="#33263f"/><circle cx="-4" cy="2" r="3" fill="#fff" stroke-width="1"/><circle cx="4" cy="2" r="3" fill="#fff" stroke-width="1"/></g></g>`;

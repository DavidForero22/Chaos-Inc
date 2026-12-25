// src/components/festive/paper.ts
// Detalles sobre la hoja y el botón: arandelas de los agujeros, subrayado y silueta de «volver arriba».

import type { CSSProperties } from "react";
import type { Festivity } from "../../utils/festivities";
import { clover, ring, seeded, toImage } from "./shapes";

/* --- ARANDELAS: el agujero (radio 10) queda libre --- */

function wreath() {
	const random = seeded(9);
	const needles = ["", ""];
	for (let i = 0; i < 110; i++) {
		const angle = i * 0.114;
		const r = 12 + random() * 8;
		const lean = angle + 1 + random() * 0.8;
		needles[i % 2] += `M${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}l${(Math.cos(lean) * 6).toFixed(1)} ${(Math.sin(lean) * 6).toFixed(1)}`;
	}
	return `<circle r="16" fill="none" stroke="#2d5535" stroke-width="8"/><path d="${needles[0]}" stroke="#1f3d26" stroke-width="1.5"/><path d="${needles[1]}" stroke="#5b8553" stroke-width="1.5"/>${ring(5, '<circle cx="16" r="2.6" fill="#b3302a"/>', 20)}<path d="M0 19C-10 12 -13 22 0 20C13 22 10 12 0 19L-5 28M0 19L5 28" fill="#b3302a" stroke="#6d1712"/>`;
}

export const HOLE_RING: Record<Festivity, string> = {
	christmas: wreath(),
	chinese: `<path fill-rule="evenodd" d="M0 -23a23 23 0 1 0 .01 0zM0 -10.5a10.5 10.5 0 1 1 -.01 0z" fill="#cfa243" stroke="#6d4c12"/><g fill="none" stroke="#8a6420" stroke-width="1.2"><circle r="20.5"/><circle r="13"/></g>${ring(4, '<path d="M-3 -18.5H3M0 -18.5V-14.5M-2.5 -15H2.5" stroke="#6d4c12" stroke-width="1.3"/>')}`,
	patrick: `${ring(4, '<path d="M-6 -9C-14 -14 -13 -25 -5 -25C-2 -25 0 -23 0 -21C0 -23 2 -25 5 -25C13 -25 14 -14 6 -9z" fill="#4f8437" stroke="#1f4417"/>', 45)}<circle r="11.5" fill="none" stroke="#3c6f2c" stroke-width="3"/>`,
	easter: `${ring(12, '<path d="M-3 -10C-7 -17 -4 -25 0 -25C4 -25 7 -17 3 -10z" fill="#fffdf6" stroke="#b5a98e" stroke-width=".9"/>')}<circle r="12" fill="none" stroke="#dcae3a" stroke-width="4"/>`,
	halloween: `<path fill-rule="evenodd" d="M0 -20C13 -25 25 -14 24 1C23 16 13 23 0 21C-13 23 -23 16 -24 1C-25 -14 -13 -25 0 -20zM0 -10.5a10.5 10.5 0 1 1 -.01 0z" fill="#cd7426" stroke="#4f270b" stroke-width="1.1"/><path d="M-2 -20C-3 -25 1 -28 5 -28L6 -25C3 -25 2 -23 3 -20z" fill="#5d6b34" stroke="#2f3819"/><path d="M-13 -19Q-23 1 -13 20M13 -19Q23 1 13 20" fill="none" stroke="#8f4a12" stroke-width="1.2"/><path d="M-13 -9L-8 -15L-4 -11zM13 -9L8 -15L4 -11z" fill="#3a1c08"/>`,
};

/* --- SUBRAYADO del titular: un trozo que se repite a lo ancho --- */

const HEIGHT = 26;
const RED = "#c4261d";
const stroke = (d: string, color: string, width: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

function firLine() {
	const random = seeded(33);
	let needles = "";
	for (let x = 4; x < 120; x += 13) needles += `M${x} 11l9 ${-(5 + random() * 4).toFixed(1)}M${x + 5} 11l9 ${(5 + random() * 4).toFixed(1)}`;
	return `${stroke("M-2 11Q32 9 65 11T132 11", "#2d5a34", 2.6)}${stroke(needles, "#2d5a34", 1.5)}<circle cx="62" cy="13" r="3.5" fill="${RED}"/><circle cx="69" cy="9" r="3.5" fill="${RED}"/>`;
}

const drip = (x: number, length: number) =>
	`<path d="M${x - 2.5} 7Q${x - 1} 11 ${x - 1} ${7 + length}a2.3 2.8 0 1 0 2 0Q${x + 1} 11 ${x + 2.5} 7z" fill="${RED}"/>`;

const LINES: Record<Festivity, { width: number; shape: string; stretch?: boolean }> = {
	christmas: { width: 130, shape: firLine() },
	// Una sola pincelada: se estira entera, como la raya normal
	chinese: { width: 900, stretch: true, shape: `<path d="M0 13C180 3 540 5 898 3C810 10 630 11 468 13C270 15 90 17 0 13z" fill="#b3201a"/>${stroke("M540 14L837 10M630 18L774 15", "#b3201a", 1.3)}` },
	patrick: { width: 160, shape: `${stroke("M-2 11Q40 9 80 11T162 11", "#2f6e28", 2.6)}${stroke("M62 17Q100 14 140 16", "#2f6e28", 2)}<g transform="translate(30 12) rotate(-12) scale(.68)">${clover("#4f8437")}</g>` },
	easter: { width: 72, shape: `${stroke("M-12 7L0 15L12 7L24 15L36 7L48 15L60 7L72 15L84 7", "#6b4a97", 2.4)}<circle cx="12" cy="16" r="2" fill="#c4467a"/><circle cx="36" cy="16" r="2" fill="#1f7f96"/><circle cx="60" cy="16" r="2" fill="#d9822b"/>` },
	halloween: { width: 300, shape: `${stroke("M-2 9Q75 7 150 9T302 9", RED, 2.8)}${stroke("M30 14Q130 11 250 13", RED, 2)}${drip(38, 11)}${drip(104, 5)}${drip(171, 14)}${drip(243, 7)}` },
};

/** Variables que cambian la raya del titular (ver MainMenuPage.module.css) */
export function underline(festivity: Festivity) {
	const { width, shape, stretch } = LINES[festivity];
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" preserveAspectRatio="none">${shape}</svg>`;
	return {
		"--ar-subrayado": `url("${toImage(svg)}")`,
		"--ar-subrayado-alto": `${HEIGHT}px`,
		"--ar-subrayado-ancho": stretch ? "100%" : `${width}px`,
		"--ar-subrayado-repite": stretch ? "no-repeat" : "round no-repeat",
	} as CSSProperties;
}

/* --- BOTÓN «volver arriba»: cambia la silueta, no el color ni el tamaño --- */

const DARK = "var(--ar-teal-osc)";
const PALE = "#4a8b8c";

export const BUTTON_SHAPE: Record<Festivity, string> = {
	christmas: `<path d="M0 -33a4 4 0 1 1 .1 0" fill="none" stroke="${DARK}" stroke-width="2"/><path d="M-7 -34H7V-25H-7z" fill="${DARK}"/><circle r="28"/><path d="M-26 -10Q0 -3 26 -10M-26 11Q0 18 26 11" fill="none" stroke="${PALE}" stroke-width="2.5"/><path d="M-19 -13Q-14 -20 -7 -22" fill="none" stroke="#fff" opacity=".5" stroke-width="3" stroke-linecap="round"/>`,
	chinese: `<path d="M0 -38V-28M-4 28V40M0 28V43M4 28V40" stroke="${DARK}" stroke-width="2"/><path d="M-12 -31H12V-24H-12zM-12 24H12V31H-12z" fill="${DARK}"/><ellipse rx="31" ry="27"/><path d="M-10 -25Q-24 0 -10 25M10 -25Q24 0 10 25" fill="none" stroke="${PALE}" stroke-width="2"/>`,
	patrick: `${ring(4, `<path d="M0 0C-22 -9 -22 -36 -9 -36C-4 -36 0 -33 0 -29C0 -33 4 -36 9 -36C22 -36 22 -9 0 0z"/><path d="M0 -17V-26" stroke="${PALE}" stroke-width="2"/>`, 45)}<circle r="17"/>`,
	easter: `<path d="M0 -34C16 -34 28 -10 28 5C28 21 15 29 0 29C-15 29 -28 21 -28 5C-28 -10 -16 -34 0 -34z"/><path d="M-21 -17L-14 -22L-7 -17L0 -22L7 -17L14 -22L21 -17M-26 14L-18 19L-9 14L0 19L9 14L18 19L26 14" fill="none" stroke="${PALE}" stroke-width="2.5"/>`,
	halloween: `<path d="M-3 -26C-4 -34 2 -38 8 -38L10 -33C6 -33 4 -31 5 -26z" fill="${DARK}"/><path d="M0 -25C16 -32 32 -18 31 1C30 21 16 29 0 27C-16 29 -30 21 -31 1C-32 -18 -16 -32 0 -25z"/><path d="M-15 -26Q-28 1 -15 26M15 -26Q28 1 15 26" fill="none" stroke="${PALE}" stroke-width="2"/>`,
};

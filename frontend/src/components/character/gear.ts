// src/components/character/gear.ts
// Lo que los personajes agarran, lanzan y reciben en las animaciones de la mesa. Cada dibujo va centrado
// en (0, 0), por donde se coge, y mirando a la derecha, en las medidas del personaje (draw.ts).

import { INK } from "./paint";

const spot = (x: number, y: number, r = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7a4a1e" stroke="none"/>`;

export const GEAR = {
	stapler:
		'<path d="M-40 15Q4 7 44 13L43 23H-40Z" fill="#33424d"/><path d="M-37 3H41V12H-37Z" fill="#d6dedc"/>'
		+ '<path d="M-41 3Q-46-22-26-23L35-13Q46-10 42 3Z" fill="#1f4fc0"/><path d="M-22-15L28-7" stroke="#8fb0f5" stroke-width="4"/>',
	potato:
		'<path d="M-25-6Q-22-22-3-21Q19-23 26-7Q31 11 12 19Q-9 24-22 13Q-29 5-25-6Z" fill="#cf9a52"/>'
		+ `<path d="M-14-11Q-6-16 4-14" stroke="#efc98c" stroke-width="4"/>${spot(-10, 6)}${spot(6, 0)}${spot(14, 9)}${spot(0, 13, 1.4)}`,
	folder:
		'<path d="M-30-24H-8L-2-17H30V24H-30Z" fill="#c8281f"/><path d="M-25-14L27-13L26 19L-26 18Z" fill="#fffdf4" stroke-width="3"/>'
		+ '<path d="M-30-8H30V24H-30Z" fill="#e0483b"/><path d="M-17 1H17V14H-17Z" fill="#fffdf4" stroke-width="3"/><path d="M-10 7.500H10" stroke-width="3"/>',
	cup:
		'<path d="M17-9Q33-10 30 3Q28 13 15 11" stroke-width="9.500"/><path d="M17-9Q33-10 30 3Q28 13 15 11" stroke="#fffdf6" stroke-width="3"/>'
		+ '<path d="M-20-17H20L15 17Q0 22-15 17Z" fill="#fffdf6"/><path d="M-20-17H20L18.500-7H-18.500Z" fill="#a8432c"/>',
	mug:
		'<path d="M16-12H29Q33 0 28 12H16" stroke-width="9.500"/><path d="M16-12H29Q33 0 28 12H16" stroke="#e9f1f2" stroke-width="3"/>'
		+ '<path d="M-18-16H18L16 22H-16Z" fill="#ffb92e"/><path d="M-8-4V14M4-4V14" stroke="#ffe08a" stroke-width="4"/>'
		+ '<path d="M-21-13Q-27-24-15-25Q-10-34 0-28Q11-34 15-25Q27-23 21-13Q10-8 0-13Q-11-8-21-13Z" fill="#fffdf6"/>',
	/** Al hombro: (0, 0) es el centro del tubo, y la boca queda a 66 */
	launcher:
		'<path d="M-14 12L-20 34L-9 36L-2 13ZM30 12L28 33L39 33L42 12Z" fill="#8b3a2a"/>'
		+ '<path d="M-62-15L-76-23V23L-62 15Z" fill="#7a2f22"/><path d="M-62-13H46V13H-62Z" fill="#4b545b"/><path d="M-40-6H34" stroke="#8b979e" stroke-width="4"/>'
		+ '<path d="M46-17L66-23V23L46 17Z" fill="#33424d"/><path d="M-2-13V-24H20V-13" fill="#33424d"/>',
	shield: '<path d="M0-44Q17-33 36-34Q40 16 0 44Q-40 16-36-34Q-17-33 0-44Z" fill="#6cbcf0"/><path d="M20-27Q28-27 29-26Q30 8 4 32Q22 2 20-27Z" fill="#3f93cf" stroke="none"/>',
	/** El dorso de una carta de la mano */
	card: '<path d="M-19-27H19V27H-19Z" fill="#1f5a5e"/><path d="M-13-21H13V21H-13Z" stroke="#ffd935" stroke-width="2.500"/><path d="M-6 0L0-8L6 0L0 8Z" fill="#ffd935" stroke="none"/>',
	burst: '<path d="M0-44L10-20L34-34L24-10L48-4L26 8L38 30L13 21L4 46L-8 22L-32 34L-23 10L-47 2L-23-9L-34-32L-11-20Z" fill="#ffd935"/><path d="M0-20L6-7L20-4L9 4L11 18L0 10L-12 17L-9 3L-20-5L-6-7Z" fill="#fffdf6" stroke="none"/>',
	puff: '<path d="M-24 8Q-36 2-28-10Q-24-22-10-18Q-2-30 10-20Q26-22 26-8Q38 2 26 12Q18 24 4 17Q-12 24-24 8Z" fill="#fbf4e2"/>',
} as const;

export type Gear = keyof typeof GEAR;

/** Un dibujo suelto, en una caja de lado `size` con el centro en medio */
export const gearSvg = (gear: Gear, size = 120) =>
	`<svg viewBox="${-size / 2} ${-size / 2} ${size} ${size}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">${GEAR[gear]}</svg>`;

/** Un inspector de la carta Inspección, de medio cuerpo y con los pies en y = 100 */
export const INSPECTOR =
	'<path d="M-62 100Q-60 28-26 16L26 16Q60 28 62 100Z" fill="#1d1b22"/><path d="M-16 14L0 46L16 14Z" fill="#fffdf6"/><path d="M-6 22H6L9 60L0 72L-9 60Z" fill="#c8281f"/>'
	+ '<path d="M-31-32Q-33-74 0-75Q33-74 31-32Q29 8 0 18Q-29 8-31-32Z" fill="#fbf6e6"/><path d="M-34-40Q-38-80 0-83Q38-80 34-40Q22-62 0-60Q-22-62-34-40Z" fill="#1d1b22"/>'
	+ `<path d="M-33-38L-3-35Q-4-15-17-15Q-31-16-33-38ZM33-38L3-35Q4-15 17-15Q31-16 33-38Z" fill="${INK}"/><path d="M-26-32L-18-31M8-31L17-32" stroke="#fffdf6" stroke-width="3"/><path d="M-10 2L11 0" stroke-width="4"/>`;

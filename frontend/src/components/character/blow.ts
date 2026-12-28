// src/components/character/blow.ts
// Los dibujos de las viñetas del golpe final (game/animations/FinalBlow): quien lanza, lo que vuela y quien
// lo recibe. Hay una versión por cada carta que puede acabar la partida.

import { drawArms, drawCharacter, type Side } from "./draw";
import { GEAR, INSPECTOR, type Gear } from "./gear";
import { held, stillLimb, type Point } from "./limbs";
import { INK } from "./paint";
import { toLook, type CharacterLook, type Mood } from "./pieces";

export type Weapon = "stapler" | "potato" | "folder";

/** Fondo y rayos de cada viñeta */
export const BLOW_COLORS: Record<Weapon, [string, string][]> = {
	stapler: [["#ffd935", "#ffe98a"], ["#1f63e6", "#5b90f2"], ["#c8281f", "#e2574b"]],
	potato: [["#e8842c", "#f6a75a"], ["#5b8c3a", "#7fb157"], ["#c8281f", "#e2574b"]],
	folder: [["#6a4c86", "#8b6ca9"], ["#ffd935", "#ffe98a"], ["#c8281f", "#e2574b"]],
};

const svg = (viewBox: string, content: string) =>
	`<svg viewBox="${viewBox}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`;

/** Rayos que salen de un punto (en tantos por ciento) y llenan la viñeta */
export function rays([base, light]: [string, string], x = 50, y = 50) {
	const spokes = Array.from({ length: 14 }, (_, i) => {
		const a = (i / 14) * Math.PI * 2, b = a + Math.PI / 17;
		const at = (angle: number) => `${(x + Math.cos(angle) * 220).toFixed(1)} ${(y + Math.sin(angle) * 220).toFixed(1)}`;
		return `M${x} ${y}L${at(a)}L${at(b)}Z`;
	}).join("");
	return `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0H100V100H0Z" fill="${base}"/><path d="${spokes}" fill="${light}"/></svg>`;
}

function person(look: CharacterLook | null | undefined, mood: Mood, limbs: { side: Side; hand: Point; elbow?: "out" | "up"; grip?: string }[], over = "") {
	const pieces = { ...toLook(look), mood };
	const arms = drawArms(pieces);
	return `${drawCharacter(pieces, "none")}<defs>${arms.defs}</defs>${over}${limbs.map(({ side, hand, ...options }) => stillLimb(arms, side, hand, options)).join("")}`;
}

/** 1: quien lanza, a punto de soltar */
export function thrower(weapon: Weapon, look: CharacterLook | null | undefined) {
	const box = "-20 40 340 320";
	if (weapon === "potato") {
		const tube = `<g transform="translate(176 270) rotate(-8)">${GEAR.launcher}</g>`;
		return svg(box, person(look, "enfadado", [{ side: "right", hand: { x: 214, y: 288 } }, { side: "left", hand: { x: 160, y: 299 } }], tube));
	}
	const hand: Point = { x: 236, y: 218 };
	const thrown = person(look, "enfadado", [
		{ side: "right", hand, grip: held(weapon, { x: hand.x + 4, y: hand.y - 6 }, -38, 1) },
		{ side: "left", hand: { x: 74, y: 330 } },
	]);
	const crew = weapon === "folder" ? `<g transform="translate(20 262) scale(1.5)">${INSPECTOR}</g><g transform="translate(284 262) scale(-1.5 1.5)">${INSPECTOR}</g>` : "";
	return svg(box, `${crew}<g transform="rotate(-6 150 300)">${thrown}</g>`);
}

const streaks = (count: number, color: string) =>
	Array.from({ length: count }, (_, i) => {
		const y = -58 + (i * 116) / (count - 1), from = -190 - ((i * 47) % 60), to = -62 - Math.abs(y) * 0.2 - ((i * 31) % 26);
		return `<path d="M${from} ${y}H${to}" stroke="${color}" stroke-width="${4 + (i % 3) * 2}"/>`;
	}).join("");

/** 2: lo que ha lanzado, volando hacia quien lee */
export function flying(weapon: Weapon) {
	const one = (gear: Gear, x: number, y: number, size: number, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${GEAR[gear]}</g>`;
	const things = weapon === "folder"
		? one("folder", -52, 30, 1.05, -24) + one("folder", 88, -34, 1.1, 20) + one("folder", 14, -4, 1.7, -8)
		: weapon === "potato" ? one("puff", -112, 6, 1.5, 0) + one("potato", 14, 0, 2.5, -14) : one("stapler", 14, 2, 1.9, -12);
	return svg("-200 -75 400 150", streaks(7, "#fffdf6") + things);
}

/** 3: quien lo recibe */
export function victim(weapon: Weapon, look: CharacterLook | null | undefined) {
	const burst = `<g transform="translate(86 176) scale(1.5)">${GEAR.burst}</g>`;
	const thing = weapon === "folder"
		? `<g transform="translate(66 150) rotate(-32) scale(1.15)">${GEAR.folder}</g><g transform="translate(262 232) rotate(24) scale(0.9)">${GEAR.folder}</g><g transform="translate(40 262) rotate(18) scale(0.8)">${GEAR.folder}</g>`
		: `<g transform="translate(70 164) rotate(${weapon === "potato" ? 24 : 16}) scale(${weapon === "potato" ? 1.4 : 1.15})">${GEAR[weapon]}</g>`;
	const hurt = person(look, "herido", [{ side: "left", hand: { x: 56, y: 236 }, elbow: "out" }, { side: "right", hand: { x: 250, y: 232 } }]);
	return svg("-30 60 380 270", `<g transform="rotate(11 150 300)">${hurt}</g>${burst}${thing}`);
}

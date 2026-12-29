// src/utils/shopSounds.ts
// Los sonidos de las monedas y de la tienda: la caja registradora de la nómina y la máquina de vending. sounds.ts dice cuándo.

import { hiss, hum, mutedTrumpet, thump, vibraphone } from "./instruments";

type Ctx = BaseAudioContext;

/** Una moneda contra otra: parciales que no son armónicos y se apagan a distinto ritmo */
function clink(ctx: Ctx, out: AudioNode, at: number, hz: number, volume: number, length: number) {
	for (const [ratio, part, decay] of [[1, 1, 1], [1.51, 0.75, 0.8], [2.13, 0.5, 0.6], [2.87, 0.32, 0.45], [3.9, 0.16, 0.3]]) {
		thump(ctx, out, at, hz * ratio, length * decay, volume * part);
	}
	hiss(ctx, out, at, 0.006, volume * 1.4, 7000, { type: "highpass" });
}

/* ───────────── La nómina ───────────── */

/** Una tecla de la caja registradora; `step` alterna entre dos */
export function tillKey(ctx: Ctx, out: AudioNode, at: number, step: number) {
	const other = step % 2;
	hiss(ctx, out, at, 0.012, 0.6, 1500 + other * 500, { focus: 3 });
	thump(ctx, out, at, 250 + other * 50, 0.035, 0.42, { type: "triangle" });
}

/** «Cha-ching»: el cajón que salta, la campanilla y las monedas de dentro */
export function chaChing(ctx: Ctx, out: AudioNode, at: number) {
	hiss(ctx, out, at, 0.05, 0.3, 2600, { to: 1500 });
	hiss(ctx, out, at + 0.07, 0.07, 0.34, 3400, { to: 1900 });
	thump(ctx, out, at + 0.07, 190, 0.1, 0.4, { to: 80 });
	for (const [hz, volume] of [[2093, 0.115], [2637, 0.092]]) {
		for (const [ratio, part, length] of [[1, 1, 0.9], [2.76, 0.3, 0.4], [5.4, 0.12, 0.15]]) thump(ctx, out, at + 0.15, hz * ratio, length, volume * part);
	}
	[2670, 2870, 2590, 3150].forEach((hz, i) => clink(ctx, out, at + 0.24 + i * 0.045, hz, 0.028, 0.16));
}

/* ───────────── La máquina ───────────── */

/** La moneda entra por la ranura, rueda por dentro y llega al fondo */
export function coinSlot(ctx: Ctx, out: AudioNode, at: number) {
	clink(ctx, out, at, 2600, 0.13, 0.12);
	[0.09, 0.145, 0.19, 0.225].forEach((wait, i) => {
		hiss(ctx, out, at + wait, 0.012, 0.2, 2100 - i * 260, { focus: 3 });
		clink(ctx, out, at + wait, 1900 - i * 130, 0.03, 0.05);
	});
	thump(ctx, out, at + 0.29, 210, 0.08, 0.42, { to: 105 });
	hiss(ctx, out, at + 0.29, 0.02, 0.3, 1200, { focus: 2 });
}

/** El motor del muelle, con sus roces */
export function coilMotor(ctx: Ctx, out: AudioNode, at: number, length: number) {
	hum(ctx, out, at, 92, length, 0.13);
	hum(ctx, out, at, 184, length, 0.07);
	for (let wait = 0.05, i = 0; wait < length - 0.03; wait += 0.082, i++) hiss(ctx, out, at + wait, 0.018, 0.12 + 0.05 * (i % 2), 1500 + (i % 3) * 220, { focus: 2.4 });
	hiss(ctx, out, at, 0.015, 0.3, 1800, { focus: 2 });
	hiss(ctx, out, at + length, 0.02, 0.34, 1200, { focus: 2 });
}

/** La prenda llega al cajón, rebota y la trampilla se balancea */
export function trayLanding(ctx: Ctx, out: AudioNode, at: number) {
	thump(ctx, out, at, 150, 0.2, 0.5, { to: 58 });
	thump(ctx, out, at, 415, 0.13, 0.16);
	hiss(ctx, out, at, 0.09, 0.42, 900, { to: 420 });
	thump(ctx, out, at + 0.13, 135, 0.09, 0.26, { to: 70 });
	hiss(ctx, out, at + 0.13, 0.04, 0.16, 800);
	for (const [wait, volume] of [[0.2, 1], [0.33, 0.5], [0.42, 0.25]]) {
		hiss(ctx, out, at + wait, 0.02, 0.32 * volume, 1600, { focus: 2 });
		thump(ctx, out, at + wait, 330, 0.06, 0.24 * volume, { type: "triangle", to: 240 });
	}
}

/** Se queda enganchada y el muelle cruje */
export function jam(ctx: Ctx, out: AudioNode, at: number) {
	hiss(ctx, out, at + 0.06, 0.09, 0.14, 1900, { focus: 6, to: 1300 });
	hiss(ctx, out, at + 0.33, 0.07, 0.08, 1500, { focus: 6, to: 1900 });
}

/** Un golpe a la chapa; el segundo (`step` 1), más fuerte */
export function machineBang(ctx: Ctx, out: AudioNode, at: number, step: number) {
	const force = step ? 1 : 0.7;
	thump(ctx, out, at, 118, 0.26, 0.55 * force, { to: 52 });
	thump(ctx, out, at, 287, 0.22, 0.24 * force);
	hiss(ctx, out, at, 0.04, 0.5 * force, 1100, { to: 600 });
	for (let i = 0; i < 5; i++) hiss(ctx, out, at + 0.05 + i * 0.034, 0.014, 0.15 * force * (1 - i * 0.17), 2800 + (i % 2) * 700, { focus: 3 });
}

/** La fiesta de las compras grandes */
export function shopFanfare(ctx: Ctx, out: AudioNode, at: number) {
	["G4", "C5", "E5", "G5"].forEach((name, i) => vibraphone(ctx, out, at + i * 0.09, name, 0.16, 0.6));
	["C5", "E5"].forEach((name, i) => {
		mutedTrumpet(ctx, out, at + 0.38, name, 0.12 - i * 0.04, 0.12);
		mutedTrumpet(ctx, out, at + 0.56, name, 0.13 - i * 0.04, 0.55);
	});
}

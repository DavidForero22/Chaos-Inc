// src/utils/matchEndSounds.ts
// Lo que suena al acabar la partida: las dos melodías de hilo musical, la nómina y la subida de nivel.
// Los usa utils/sounds.ts; los tiempos van con MatchIntro.tsx.

import { bass, electricPiano, hiss, hum, mutedTrumpet, thump, vibraphone } from "./instruments";

type Ctx = BaseAudioContext;
/** Nota y puesto en el compás */
type Line = [name: string, beat: number][];

/** El sello cae a los 0,56 s */
const STAMP_AT = 0.56;
const MELODY_AT = STAMP_AT + 0.16;

/** El tampón contra el papel */
export function stamp(ctx: Ctx, out: AudioNode, at: number) {
	thump(ctx, out, at, 135, 0.2, 0.9, { to: 46 });
	hiss(ctx, out, at, 0.05, 0.55, 900, { type: "lowpass" });
	hiss(ctx, out, at + 0.012, 0.09, 0.16, 2400, { focus: 1 });
	hiss(ctx, out, at + 0.13, 0.05, 0.06, 3400, { focus: 2 });
}

/** Bossa de ascensor: piano eléctrico, vibráfono, contrabajo y maracas */
export function victory(ctx: Ctx, out: AudioNode, at: number) {
	stamp(ctx, out, at + STAMP_AT);
	const time = (beat: number) => at + MELODY_AT + beat * 0.19;
	const chords = [["F3", "A3", "C4", "E4"], ["F3", "B3", "E4"], ["E3", "A3", "D4", "G4"]];
	const melody: Line = [["A4", 0], ["C5", 1], ["D5", 2], ["F5", 3], ["E5", 5], ["D5", 6], ["B4", 7], ["C5", 8], ["G5", 9], ["C6", 10]];
	const low: Line = [["D2", 0], ["A2", 3], ["G2", 4], ["D2", 7], ["C2", 8], ["G2", 11]];

	chords.forEach((chord, i) => chord.forEach((name, k) => electricPiano(ctx, out, time(i * 4) + k * 0.008, name, 0.14, i === 2 ? 1.7 : 0.8)));
	melody.forEach(([name, beat]) => vibraphone(ctx, out, time(beat), name, 0.39, beat === 10 ? 1.8 : 0.7));
	low.forEach(([name, beat]) => bass(ctx, out, time(beat), name, 0.65, 0.7));
	for (let i = 0; i < 12; i++) hiss(ctx, out, time(i), 0.05, i % 2 ? 0.04 : 0.08, 7000, { type: "highpass" });
}

/** La misma en tono menor; el último acorde se cae como una cinta que se para */
export function defeat(ctx: Ctx, out: AudioNode, at: number) {
	stamp(ctx, out, at + STAMP_AT);
	const time = (beat: number) => at + MELODY_AT + beat * 0.21;
	const melody: Line = [["F5", 0], ["Eb5", 1], ["D5", 2], ["C5", 3], ["B4", 5], ["Ab4", 6], ["F4", 7]];
	const low: Line = [["D2", 0], ["Ab2", 3], ["G2", 4], ["D2", 7], ["C2", 8]];

	[["F3", "Ab3", "C4"], ["F3", "Ab3", "B3"]].forEach((chord, i) => chord.forEach((name) => electricPiano(ctx, out, time(i * 4), name, 0.16, 0.8)));
	melody.forEach(([name, beat]) => vibraphone(ctx, out, time(beat), name, 0.38, 0.6));
	low.forEach(([name, beat]) => bass(ctx, out, time(beat), name, 0.68, 0.7));
	for (let i = 0; i < 8; i++) hiss(ctx, out, time(i), 0.05, i % 2 ? 0.04 : 0.07, 7000, { type: "highpass" });
	["Eb3", "G3", "C4", "Eb4"].forEach((name) => electricPiano(ctx, out, time(8), name, 0.18, 1.5, -900));
}

/** Una línea de la impresora de tiques */
export function printLine(ctx: Ctx, out: AudioNode, at: number) {
	for (let i = 0; i < 11; i++) hiss(ctx, out, at + i * 0.018, 0.012, i % 3 ? 0.13 : 0.18, 2100 + 160 * (i % 4), { focus: 1.8 });
	hum(ctx, out, at, 128, 0.2, 0.05);
}

/** La última: además, corta el papel */
export function printLastLine(ctx: Ctx, out: AudioNode, at: number) {
	printLine(ctx, out, at);
	hiss(ctx, out, at + 0.25, 0.016, 0.5, 4200, { focus: 1.4 });
	hiss(ctx, out, at + 0.285, 0.03, 0.3, 2300, { focus: 1.4 });
}

/** Un clic del contador de experiencia; `step`, de 0 a 10, lo hace más agudo */
export function counterClick(ctx: Ctx, out: AudioNode, at: number, step: number) {
	const filled = step / 10;
	hiss(ctx, out, at, 0.01, 0.3, 1700 * 2 ** (filled * 0.9), { focus: 5 });
	hiss(ctx, out, at + 0.016, 0.012, 0.16, 2900 * 2 ** (filled * 0.6), { focus: 4 });
	thump(ctx, out, at, 420 * 2 ** filled, 0.03, 0.12, { type: "triangle" });
}

/** Minifanfarria con sordina */
export function levelUp(ctx: Ctx, out: AudioNode, at: number) {
	for (const [name, wait, length, volume] of [["G4", 0, 0.1, 0.13], ["G4", 0.12, 0.1, 0.13], ["C5", 0.24, 0.5, 0.13], ["E4", 0.24, 0.5, 0.07]] as const) {
		mutedTrumpet(ctx, out, at + wait, name, volume, length);
	}
}

/** La larga, para cuando se estrena rango */
export function promotion(ctx: Ctx, out: AudioNode, at: number) {
	for (const [name, wait, length, volume] of [
		["G4", 0, 0.1, 0.13], ["G4", 0.12, 0.1, 0.13], ["C5", 0.24, 0.16, 0.13], ["E4", 0.24, 0.16, 0.07],
		["E5", 0.44, 0.16, 0.13], ["G5", 0.62, 0.85, 0.13], ["E5", 0.62, 0.85, 0.08], ["C5", 0.62, 0.85, 0.08],
	] as const) {
		mutedTrumpet(ctx, out, at + wait, name, volume, length);
	}
	hiss(ctx, out, at + 0.62, 1, 0.07, 6500, { type: "highpass" });
	bass(ctx, out, at + 0.62, "C3", 0.45, 0.8, 0.4);
}

/** El periódico o la impresora que entran */
export function slide(ctx: Ctx, out: AudioNode, at: number) {
	hiss(ctx, out, at, 0.3, 0.14, 1500, { focus: 0.7, to: 4200 });
	hiss(ctx, out, at + 0.12, 0.18, 0.07, 4000, { type: "highpass" });
}

/** Las tres tiras de celofán; coinciden con la animación de Payslip.module.css */
export function tape(ctx: Ctx, out: AudioNode, at: number) {
	for (const strip of [0, 0.22, 0.44]) {
		for (let i = 0; i < 9; i++) hiss(ctx, out, at + strip + i * 0.009, 0.012, 0.1 + i * 0.018, 2600 + i * 260, { focus: 1.6 });
		hiss(ctx, out, at + strip + 0.09, 0.03, 0.3, 1500, { focus: 1 });
	}
}

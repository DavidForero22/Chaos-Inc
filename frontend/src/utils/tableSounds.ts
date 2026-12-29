// src/utils/tableSounds.ts
// Los sonidos largos de la mesa: la olla de quien se queda fuera y el golpe que cierra la partida. sounds.ts dice cuándo.

import { hiss, thump } from "./instruments";

type Ctx = BaseAudioContext;
type Point = [second: number, hz: number, volume: number];

/** Un tono que resbala de un punto a otro, con su volumen */
function slide(ctx: Ctx, out: AudioNode, at: number, points: Point[], type: OscillatorType = "sine") {
	const wave = ctx.createOscillator(), gain = ctx.createGain();
	wave.type = type;
	points.forEach(([second, hz, volume], i) => {
		const move = i ? "linearRampToValueAtTime" : "setValueAtTime";
		wave.frequency[move](hz, at + second);
		gain.gain[move](volume, at + second);
	});
	wave.connect(gain).connect(out);
	wave.start(at);
	wave.stop(at + points[points.length - 1][0] + 0.02);
	return wave;
}

/** Aire: ruido con el tono y el volumen dibujados igual */
function air(ctx: Ctx, out: AudioNode, at: number, points: Point[], focus = 1.1) {
	const source = ctx.createBufferSource(), buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0);
	for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
	const band = ctx.createBiquadFilter(), gain = ctx.createGain();
	band.type = "bandpass";
	band.Q.value = focus;
	source.buffer = buffer;
	source.loop = true;
	points.forEach(([second, hz, volume], i) => {
		const move = i ? "linearRampToValueAtTime" : "setValueAtTime";
		band.frequency[move](hz, at + second);
		gain.gain[move](volume, at + second);
	});
	source.connect(band).connect(gain).connect(out);
	source.start(at);
	source.stop(at + points[points.length - 1][0] + 0.02);
}

/* ───────────── La olla ───────────── */

/** Agua que rompe a hervir y la tapa que tiembla, cada vez más deprisa */
export function boil(ctx: Ctx, out: AudioNode, at: number, length = 0.95) {
	air(ctx, out, at, [[0, 900, 0], [length * 0.4, 1400, 0.1], [length, 2300, 0.3], [length + 0.08, 2300, 0]], 0.5);
	for (let i = 0; i < 20; i++) {
		const start = length * (i / 20) ** 0.8, hz = 130 + ((i * 53) % 90), volume = 0.2 + i * 0.012;
		slide(ctx, out, at + start, [[0, hz, 0], [0.012, hz * 1.1, volume], [0.055, hz * 1.75, 0]]);
	}
	for (let i = 0; i < 13; i++) hiss(ctx, out, at + 0.12 + (length - 0.12) * Math.sqrt(i / 13), 0.022, 0.2 + i * 0.02, 720 + (i % 3) * 160, { focus: 2.5 });
}

/**
 * El pitido de la cafetera: coge aire, sube, se queda chillando y se desinfla. Son dos notas que chocan entre sí
 * y vibran a la vez, con el vapor detrás.
 */
export function whistle(ctx: Ctx, out: AudioNode, at: number, hold = 1.15) {
	const top = 0.22, end = top + hold;
	const shake = ctx.createOscillator(), depth = ctx.createGain();
	shake.frequency.value = 13;
	depth.gain.value = 26;
	shake.connect(depth);
	shake.start(at);
	shake.stop(at + end + 0.5);
	for (const [ratio, volume] of [[1, 0.34], [1.2, 0.2], [2, 0.07]]) {
		const wave = slide(ctx, out, at, [[0, 950 * ratio, 0], [0.05, 1150 * ratio, volume * 0.5], [top, 2150 * ratio, volume], [end, 2280 * ratio, volume], [end + 0.42, 780 * ratio, 0]]);
		depth.connect(wave.frequency);
	}
	air(ctx, out, at, [[0, 2600, 0], [0.06, 3400, 0.5], [end, 4200, 0.36], [end + 0.45, 1500, 0]], 0.8);
}

/* ───────────── El golpe final ───────────── */

const punch = (ctx: Ctx, out: AudioNode, at: number, volume = 1) => {
	thump(ctx, out, at, 120, 0.3, 1.1 * volume, { to: 42 });
	thump(ctx, out, at, 260, 0.09, 0.5 * volume, { to: 120 });
	hiss(ctx, out, at, 0.09, 0.8 * volume, 1100, { to: 350 });
};

export function heartbeat(ctx: Ctx, out: AudioNode, at: number) {
	thump(ctx, out, at, 70, 0.16, 1, { to: 40 });
	thump(ctx, out, at + 0.17, 58, 0.18, 0.75, { to: 34 });
}

export const incoming = (ctx: Ctx, out: AudioNode, at: number) => hiss(ctx, out, at, 1.1, 0.3, 500, { to: 2600, focus: 2 });

export function cannon(ctx: Ctx, out: AudioNode, at: number) {
	punch(ctx, out, at, 1.1);
	hiss(ctx, out, at, 0.35, 0.8, 1600, { to: 260 });
}

export function boom(ctx: Ctx, out: AudioNode, at: number) {
	thump(ctx, out, at, 110, 1.1, 1.3, { to: 26 });
	thump(ctx, out, at, 220, 0.25, 0.8, { to: 50 });
	hiss(ctx, out, at, 0.7, 1, 2600, { to: 160 });
}

/** Quien se queda fuera revienta: más seco y corto que el golpe final */
export function burst(ctx: Ctx, out: AudioNode, at: number) {
	punch(ctx, out, at);
	thump(ctx, out, at, 150, 0.6, 1, { to: 32 });
	hiss(ctx, out, at + 0.02, 0.5, 0.8, 2200, { to: 220 });
	// Y el humo que se escapa
	air(ctx, out, at + 0.3, [[0, 1800, 0], [0.12, 1500, 0.16], [0.95, 800, 0]], 0.9);
}

/** La segunda viñeta suena según lo que haya volado: metal y grapas, puré o papeles */
export function bounce(ctx: Ctx, out: AudioNode, at: number) {
	thump(ctx, out, at, 1500, 0.5, 0.16, { to: 1380 });
	thump(ctx, out, at, 2380, 0.4, 0.1, { to: 2290 });
	slide(ctx, out, at, [[0, 240, 0.25], [0.12, 620, 0.2], [0.4, 330, 0]], "triangle");
	for (let i = 0; i < 6; i++) thump(ctx, out, at + 0.24 + i * 0.075, 3400 + (i % 3) * 700, 0.05, 0.1);
}

export function splat(ctx: Ctx, out: AudioNode, at: number) {
	hiss(ctx, out, at, 0.16, 0.9, 1500, { to: 380 });
	[0.03, 0.08, 0.13, 0.2, 0.27].forEach((start, i) => slide(ctx, out, at + start, [[0, 420 - i * 40, 0], [0.012, 300, 0.24 - i * 0.03], [0.07, 120, 0]]));
}

export function paperwork(ctx: Ctx, out: AudioNode, at: number) {
	punch(ctx, out, at, 0.5);
	for (let i = 0; i < 11; i++) air(ctx, out, at + 0.03 + i * 0.075, [[0, 2600 + (i % 3) * 900, 0], [0.03, 4200 - (i % 4) * 500, 0.42 - i * 0.03], [0.11, 1900, 0]]);
}

/** Los pajaritos que dan vueltas a la cabeza */
export function birds(ctx: Ctx, out: AudioNode, at: number) {
	[0, 0.15, 0.36, 0.5].forEach((start, i) => slide(ctx, out, at + start, [[0, 2300 + (i % 2) * 400, 0], [0.02, 2700, 0.09], [0.06, 3500, 0.08], [0.1, 2600, 0]]));
}

/** Se estampa contra el cristal */
export function smack(ctx: Ctx, out: AudioNode, at: number) {
	thump(ctx, out, at, 170, 0.35, 1.1, { to: 38 });
	hiss(ctx, out, at, 0.18, 0.9, 1400, { to: 300 });
	hiss(ctx, out, at, 0.35, 0.8, 5200, { type: "highpass" });
	[2300, 3100, 2700, 3900, 4600].forEach((hz, i) => thump(ctx, out, at + 0.03 + i * 0.06, hz, 0.16, 0.13));
}

export function crack(ctx: Ctx, out: AudioNode, at: number) {
	[0, 0.05, 0.12, 0.16, 0.24].forEach((start, i) => {
		hiss(ctx, out, at + start, 0.03, 0.5, 4200 + i * 500, { type: "highpass" });
		thump(ctx, out, at + start, 2900 - i * 240, 0.05, 0.12);
	});
}

export function shatter(ctx: Ctx, out: AudioNode, at: number) {
	hiss(ctx, out, at, 0.4, 0.8, 4600, { type: "highpass" });
	punch(ctx, out, at, 0.6);
	for (let i = 0; i < 22; i++) thump(ctx, out, at + 0.04 + (i / 22) ** 1.3 * 0.85, 2100 + ((i * 677) % 3300), 0.14 + (i % 3) * 0.05, 0.13 * (1 - i / 30));
}

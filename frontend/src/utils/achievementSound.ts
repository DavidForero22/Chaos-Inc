// src/utils/achievementSound.ts
// Sonido de la carta de logro, creado con Web Audio: un naipe que cae y dos notas.

import { useSettingsStore } from "../store/ui/useSettingsStore";

/** Semitonos que sube cada logro seguido: la escala mayor, hasta una octava */
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

let context: AudioContext | null = null;

/** El navegador no deja sonar nada hasta que se toca la página */
async function wakeUp() {
	if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
	try {
		context ??= new AudioContext();
		if (context.state !== "running") await context.resume();
		return context;
	} catch {
		return null;
	}
}

// Safari solo lo permite dentro de una pulsación, así que se deja listo en cada una
if (typeof window !== "undefined") {
	for (const type of ["click", "keydown"]) {
		window.addEventListener(type, () => {
			if (context?.state !== "running" && useSettingsStore.getState().volume > 0) void wakeUp();
		});
	}
}

function note(ctx: AudioContext, out: AudioNode, start: number, hz: number, length: number) {
	const wave = ctx.createOscillator();
	const gain = ctx.createGain();
	wave.type = "triangle";
	wave.frequency.value = hz;
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.linearRampToValueAtTime(0.3, start + 0.006);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
	wave.connect(gain).connect(out);
	wave.start(start);
	wave.stop(start + length + 0.02);
}

function swish(ctx: AudioContext, out: AudioNode, start: number, length: number, volume: number, from: number, to = from) {
	const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
	const data = buffer.getChannelData(0);
	for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

	const source = ctx.createBufferSource();
	const filter = ctx.createBiquadFilter();
	const gain = ctx.createGain();
	source.buffer = buffer;
	filter.type = "bandpass";
	filter.frequency.setValueAtTime(from, start);
	filter.frequency.exponentialRampToValueAtTime(to, start + length);
	gain.gain.setValueAtTime(volume, start);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
	source.connect(filter).connect(gain).connect(out);
	source.start(start);
}

/** `step` es el puesto del logro en la tanda, desde 0: cuanto más alto, más agudo */
export async function playAchievementSound(step = 0) {
	const { volume } = useSettingsStore.getState();
	if (volume === 0) return;

	const asked = performance.now();
	const ctx = await wakeUp();
	// Si el permiso ha tardado en llegar, la carta ya no está cayendo
	if (!ctx || performance.now() - asked > 500) return;

	const out = ctx.createGain();
	out.gain.value = (volume / 100) * 0.93;
	out.connect(ctx.destination);

	const start = ctx.currentTime + 0.02;
	const pitch = 2 ** (SCALE[Math.min(step, SCALE.length - 1)] / 12);
	swish(ctx, out, start, 0.2, 0.5, 700, 3800);
	swish(ctx, out, start + 0.2, 0.03, 0.6, 2500);
	note(ctx, out, start + 0.26, 659 * pitch, 0.35);
	note(ctx, out, start + 0.36, 988 * pitch, 0.6);
}

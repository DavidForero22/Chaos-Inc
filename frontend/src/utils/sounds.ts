// src/utils/sounds.ts
// Los sonidos del juego, creados con Web Audio: cosas de oficina que se oyen a la vez que se ven.
// Reglas: suena uno a la vez (menos los que acompañan a la nómina), y nada se cuenta solo con sonido (siempre está también en pantalla).

import { useSettingsStore } from "../store/ui/useSettingsStore";
import { room } from "./instruments";
import { counterClick, defeat, levelUp, printLastLine, printLine, promotion, slide, stamp, tape, victory } from "./matchEndSounds";
import { chaChing, coilMotor, coinSlot, jam, machineBang, shopFanfare, tillKey, trayLanding } from "./shopSounds";
import { birds, boil, boom, bounce, burst, cannon, crack, heartbeat, incoming, paperwork, shatter, smack, splat, whistle } from "./tableSounds";

type Draw = (ctx: AudioContext, out: AudioNode, at: number, step: number) => void;

interface Sound {
	draw: Draw;
	/** Lo que dura, en segundos */
	length: number;
	/** Iguala el volumen de todos, medidos uno a uno */
	gain: number;
	/** Pide hacer algo: suena también con «Solo los avisos» */
	isAlert?: boolean;
	/** Corta al que esté sonando en vez de esperar a que acabe */
	cuts?: boolean;
	/** Va con una animación: suena encima de lo que haya, sin esperar ni hacer esperar */
	isLayered?: boolean;
	/** Con el eco de una sala */
	hasRoom?: boolean;
}

interface NoteOptions {
	volume?: number;
	type?: OscillatorType;
	/** Tono al que resbala */
	to?: number;
}

function note(ctx: AudioContext, out: AudioNode, start: number, hz: number, length: number, { volume = 0.3, type = "triangle", to }: NoteOptions = {}) {
	const wave = ctx.createOscillator();
	const gain = ctx.createGain();
	wave.type = type;
	wave.frequency.setValueAtTime(hz, start);
	if (to) wave.frequency.exponentialRampToValueAtTime(to, start + length);
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.linearRampToValueAtTime(volume, start + 0.006);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
	wave.connect(gain).connect(out);
	wave.start(start);
	wave.stop(start + length + 0.02);
}

function noise(ctx: AudioContext, out: AudioNode, start: number, length: number, volume: number, from: number, to = from, focus = 1) {
	const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
	const data = buffer.getChannelData(0);
	for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

	const source = ctx.createBufferSource();
	const filter = ctx.createBiquadFilter();
	const gain = ctx.createGain();
	source.buffer = buffer;
	filter.type = "bandpass";
	filter.Q.value = focus;
	filter.frequency.setValueAtTime(from, start);
	filter.frequency.exponentialRampToValueAtTime(to, start + length);
	gain.gain.setValueAtTime(volume, start);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
	source.connect(filter).connect(gain).connect(out);
	source.start(start);
}

/** Campana de mostrador: la nota y los brillos del metal */
function bell(ctx: AudioContext, out: AudioNode, start: number, hz: number, length: number, volume: number) {
	[1, 2.76, 5.4].forEach((ratio, i) =>
		note(ctx, out, start, hz * ratio, length / (i + 1), { volume: volume / (i * 2 + 1), type: "sine" }),
	);
}

/** Dos timbrazos cortos de teléfono */
function ring(ctx: AudioContext, out: AudioNode, start: number) {
	for (const burst of [0, 0.42]) {
		for (let i = 0; i < 7; i++) note(ctx, out, start + burst + i * 0.04, i % 2 ? 1480 : 1175, 0.07, { volume: 0.4 });
	}
}

/** Un papel que cae y el tampón que lo sella cuando el sello toca el papel en pantalla */
function stampedPaper(ctx: AudioContext, out: AudioNode, start: number, stampAt: number) {
	noise(ctx, out, start, 0.24, 0.4, 2600, 800);
	note(ctx, out, start + stampAt, 150, 0.16, { volume: 1, type: "sine", to: 50 });
	noise(ctx, out, start + stampAt, 0.06, 0.6, 500);
}

const SOUNDS = {
	// --- Avisos: tienes que hacer algo ---
	/** «Tu turno»: la campana del mostrador, siguiente */
	turn: {
		isAlert: true,
		length: 0.6,
		gain: 0.57,
		draw: (ctx, out, at) => bell(ctx, out, at, 1318, 0.9, 0.4),
	},
	/** «¡X te ataca!»: la grapadora de la carta y el teléfono, que pide respuesta */
	attack: {
		isAlert: true,
		cuts: true,
		length: 0.95,
		gain: 1.32,
		draw: (ctx, out, at) => {
			for (const clack of [0, 0.09]) {
				noise(ctx, out, at + clack, 0.035, 1, clack ? 1500 : 2600, undefined, 1.5);
				note(ctx, out, at + clack, clack ? 170 : 240, 0.06, { volume: 0.5, to: 90 });
			}
			ring(ctx, out, at + 0.22);
		},
	},
	/** Ataque masivo o sabotaje: solo el teléfono */
	respond: { isAlert: true, cuts: true, length: 0.75, gain: 1.3, draw: ring },
	/** Queda poco: cuatro tictacs del reloj */
	hurry: {
		isAlert: true,
		length: 0.85,
		gain: 1.24,
		draw: (ctx, out, at) => {
			for (let i = 0; i < 4; i++) {
				noise(ctx, out, at + i * 0.25, 0.03, 0.4, i % 2 ? 1500 : 2300, undefined, 3);
				note(ctx, out, at + i * 0.25, i % 2 ? 760 : 1020, 0.1, { volume: 0.6 });
			}
		},
	},

	/** Te invitan a una sala: el timbre de la puerta, «ding, dong» */
	invite: {
		isAlert: true,
		length: 1.1,
		gain: 0.62,
		draw: (ctx, out, at) => {
			bell(ctx, out, at, 784, 0.9, 0.42);
			bell(ctx, out, at + 0.34, 622, 1.2, 0.42);
		},
	},
	/** Una solicitud de amistad: unos nudillos en la puerta y una nota amable */
	friendRequest: {
		isAlert: true,
		length: 0.85,
		gain: 0.8,
		draw: (ctx, out, at) => {
			for (const knock of [0, 0.13, 0.26]) {
				note(ctx, out, at + knock, 230, 0.07, { volume: 0.7, to: 120 });
				noise(ctx, out, at + knock, 0.03, 0.4, 900, undefined, 1.5);
			}
			note(ctx, out, at + 0.44, 880, 0.4, { volume: 0.3, type: "sine" });
		},
	},

	// --- Grandes momentos: una ventana importante ---
	/** La carpeta de tu rol cae en la mesa */
	folder: {
		length: 0.5,
		gain: 0.49,
		draw: (ctx, out, at) => {
			noise(ctx, out, at, 0.24, 0.35, 700, 2400);
			note(ctx, out, at + 0.24, 130, 0.18, { volume: 1, type: "sine", to: 55 });
			noise(ctx, out, at + 0.24, 0.09, 0.8, 900, 400, 0.7);
			noise(ctx, out, at + 0.31, 0.12, 0.2, 2400, 1200);
		},
	},
	/** Era el baño: se abre la puerta y suena la cisterna */
	toilet: {
		length: 1.25,
		gain: 1.4,
		draw: (ctx, out, at) => {
			noise(ctx, out, at, 0.03, 0.8, 1900, undefined, 2);
			noise(ctx, out, at + 0.2, 1, 0.7, 1300, 260, 0.8);
			[0.75, 0.9, 1.03].forEach((d, i) => note(ctx, out, at + d, 300 + i * 60, 0.1, { volume: 0.18, type: "sine", to: 480 + i * 80 }));
		},
	},
	/** Era el cuarto de las escobas: se abre la puerta y se cae todo */
	brooms: {
		length: 0.75,
		gain: 0.8,
		draw: (ctx, out, at) => {
			noise(ctx, out, at, 0.03, 0.8, 1900, undefined, 2);
			[0.24, 0.38, 0.47, 0.53].forEach((d, i) => {
				note(ctx, out, at + d, 420 - i * 45, 0.08, { volume: 0.8 - i * 0.16 });
				noise(ctx, out, at + d, 0.05, 0.6 - i * 0.12, 1500 - i * 200, undefined, 2);
			});
		},
	},
	/** «Ahora eres el Jefe»: el papel y la megafonía, que no se confunde con la campana del turno */
	boss: {
		length: 1.1,
		gain: 0.74,
		draw: (ctx, out, at) => {
			noise(ctx, out, at, 0.16, 0.25, 1400, 3000);
			[523, 659, 784].forEach((hz, i) => {
				note(ctx, out, at + 0.14 + i * 0.2, hz, 0.6, { volume: 0.4, type: "sine" });
				note(ctx, out, at + 0.14 + i * 0.2, hz * 2, 0.35, { volume: 0.07, type: "sine" });
			});
		},
	},
	/** Carta de despido: el sello «Despedido» */
	dismissed: { cuts: true, length: 0.7, gain: 0.62, draw: (ctx, out, at) => stampedPaper(ctx, out, at, 0.42) },
	/** El sello «Has ganado» y el hilo musical */
	won: { cuts: true, hasRoom: true, length: 3, gain: 0.42, draw: victory },
	/** El sello «Has perdido» y el hilo musical que se para */
	lost: { cuts: true, hasRoom: true, length: 3, gain: 0.44, draw: defeat },
	// La nómina, al paso de MatchIntro
	print: { isLayered: true, hasRoom: true, length: 0.2, gain: 1.3, draw: printLine },
	printEnd: { isLayered: true, hasRoom: true, length: 0.35, gain: 1.3, draw: printLastLine },
	count: { isLayered: true, hasRoom: true, length: 0.05, gain: 2.6, draw: counterClick },
	levelUp: { isLayered: true, hasRoom: true, length: 0.8, gain: 0.66, draw: levelUp },
	promotion: { isLayered: true, hasRoom: true, length: 1.5, gain: 0.48, draw: promotion },
	slide: { isLayered: true, hasRoom: true, length: 0.3, gain: 1.4, draw: slide },
	stamp: { isLayered: true, hasRoom: true, length: 0.2, gain: 0.3, draw: stamp },
	tape: { isLayered: true, hasRoom: true, length: 0.6, gain: 1.3, draw: tape },
	/** Las monedas que suben y el «cha-ching» al llegar */
	till: { isLayered: true, hasRoom: true, length: 0.05, gain: 1, draw: tillKey },
	chaChing: { isLayered: true, hasRoom: true, length: 1.1, gain: 1, draw: chaChing },

	// --- La máquina de la tienda, al paso de components/shop/vending.ts ---
	coinSlot: { isLayered: true, hasRoom: true, length: 0.4, gain: 1.16, draw: coinSlot },
	coil: { isLayered: true, hasRoom: true, length: 0.7, gain: 0.8, draw: (ctx, out, at) => coilMotor(ctx, out, at, 0.7) },
	jam: { isLayered: true, hasRoom: true, length: 0.45, gain: 0.8, draw: jam },
	machineBang: { isLayered: true, hasRoom: true, length: 0.3, gain: 0.8, draw: machineBang },
	trayLanding: { isLayered: true, hasRoom: true, length: 0.5, gain: 0.8, draw: trayLanding },
	shopFanfare: { isLayered: true, hasRoom: true, length: 1.4, gain: 0.8, draw: shopFanfare },

	// --- Las animaciones de la mesa, al paso de components/game/animations ---
	/** El brazo que corta el aire */
	throw: { isLayered: true, length: 0.22, gain: 1.7, draw: (ctx, out, at) => noise(ctx, out, at, 0.2, 0.7, 500, 2600, 1.4) },
	/** El Lanzapatatas: aire comprimido y un golpe hueco */
	launch: {
		isLayered: true,
		length: 0.4,
		gain: 0.38,
		draw: (ctx, out, at) => {
			note(ctx, out, at + 0.1, 210, 0.22, { volume: 0.9, type: "sine", to: 48 });
			noise(ctx, out, at + 0.1, 0.26, 0.6, 900, 240, 0.8);
		},
	},
	/** Da en la cabeza: el golpe y la grapa */
	hit: {
		isLayered: true,
		length: 0.3,
		gain: 0.42,
		draw: (ctx, out, at) => {
			note(ctx, out, at, 190, 0.16, { volume: 0.9, type: "sine", to: 60 });
			noise(ctx, out, at, 0.05, 0.8, 1900, 900);
			note(ctx, out, at + 0.05, 620, 0.2, { volume: 0.25, to: 360 });
		},
	},
	/** Choca con el Escudo */
	blocked: { isLayered: true, length: 0.5, gain: 0.55, draw: (ctx, out, at) => { noise(ctx, out, at, 0.04, 0.6, 3000); bell(ctx, out, at, 740, 0.45, 0.4); } },
	/** Pasa de largo */
	miss: { isLayered: true, length: 0.35, gain: 0.95, draw: (ctx, out, at) => noise(ctx, out, at, 0.32, 0.6, 2400, 500, 2) },
	/** Dos tragos */
	sip: {
		isLayered: true,
		length: 0.6,
		gain: 0.5,
		draw: (ctx, out, at) => {
			for (const gulp of [0, 0.29]) {
				noise(ctx, out, at + gulp, 0.13, 0.25, 1800, 3400, 3);
				note(ctx, out, at + gulp + 0.13, 240, 0.09, { volume: 0.6, type: "sine", to: 420 });
			}
		},
	},
	/** La carta se clava en su hueco */
	equip: { isLayered: true, length: 0.2, gain: 0.48, draw: (ctx, out, at) => { note(ctx, out, at, 260, 0.1, { volume: 0.9, to: 110 }); noise(ctx, out, at, 0.04, 0.7, 2200, undefined, 1.5); } },
	/** Una carta que cambia de manos */
	grab: { isLayered: true, length: 0.12, gain: 1.3, draw: (ctx, out, at) => noise(ctx, out, at, 0.09, 0.7, 2600, 1300, 1.2) },
	flick: { isLayered: true, length: 0.2, gain: 1.6, draw: (ctx, out, at) => noise(ctx, out, at, 0.16, 0.6, 1200, 4200, 2) },
	/** Quedarse fuera: rompe a hervir, pita como una olla y revienta */
	boil: { isLayered: true, length: 1.05, gain: 0.55, draw: boil },
	whistle: { isLayered: true, length: 1.85, gain: 0.6, draw: (ctx, out, at) => whistle(ctx, out, at, 0.58) },
	burst: { isLayered: true, length: 1.4, gain: 0.45, draw: burst },
	// El golpe final, al paso de FinalBlow
	heartbeat: { isLayered: true, length: 0.4, gain: 0.5, draw: heartbeat },
	incoming: { isLayered: true, length: 1.2, gain: 0.5, draw: incoming },
	cannon: { isLayered: true, length: 0.5, gain: 0.45, draw: cannon },
	boom: { isLayered: true, length: 1.2, gain: 0.42, draw: boom },
	bounce: { isLayered: true, length: 0.8, gain: 0.5, draw: bounce },
	splat: { isLayered: true, length: 0.5, gain: 0.5, draw: splat },
	paperwork: { isLayered: true, length: 1, gain: 0.5, draw: paperwork },
	birds: { isLayered: true, length: 0.7, gain: 0.6, draw: birds },
	smack: { isLayered: true, length: 0.6, gain: 0.45, draw: smack },
	crack: { isLayered: true, length: 0.4, gain: 0.5, draw: crack },
	shatter: { isLayered: true, length: 1.2, gain: 0.45, draw: shatter },
	/** La carta de logro: un naipe que cae y dos notas */
	achievement: {
		length: 0.9,
		gain: 0.93,
		draw: (ctx, out, at, step) => {
			const pitch = 2 ** (SCALE[Math.min(step, SCALE.length - 1)] / 12);
			noise(ctx, out, at, 0.2, 0.5, 700, 3800);
			noise(ctx, out, at + 0.2, 0.03, 0.6, 2500);
			note(ctx, out, at + 0.26, 659 * pitch, 0.35);
			note(ctx, out, at + 0.36, 988 * pitch, 0.6);
		},
	},
} satisfies Record<string, Sound>;

export type SoundId = keyof typeof SOUNDS;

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

const isMuted = (sound: Sound) => {
	const { volume, onlyAlerts } = useSettingsStore.getState();
	return volume === 0 || (onlyAlerts && !sound.isAlert);
};

/** El que suena ahora y el que espera */
let current: { id: SoundId; startedAt: number; endsAt: number; out?: GainNode } | null = null;
let waiting: number | undefined;

/** Los que acompañan a una animación, por si se salta */
let layers: { out: GainNode; endsAt: number }[] = [];

/** Si se va a oír: con sonido, la animación deja sitio a la melodía */
export const isAudible = (id: SoundId) => !isMuted(SOUNDS[id]);

/** Corta todo lo que suena o espera */
export function stopSounds() {
	window.clearTimeout(waiting);
	for (const out of [current?.out, ...layers.map((l) => l.out)]) {
		if (context) out?.gain.setTargetAtTime(0, context.currentTime, 0.03);
	}
	current = null;
	layers = [];
}

/** `step` es el puesto en la tanda, desde 0: cuanto más alto, más agudo */
export async function playSound(id: SoundId, step = 0) {
	const sound: Sound = SOUNDS[id];
	if (isMuted(sound)) return;

	const now = performance.now();
	if (sound.isLayered) {
		const ctx = await wakeUp();
		if (!ctx || performance.now() - now > 200) return;
		layers = layers.filter((l) => l.endsAt > now);
		layers.push({ out: start(ctx, sound, step), endsAt: now + sound.length * 1000 + 1000 });
		return;
	}
	if (current && now < current.endsAt) {
		if (current.id === id && now - current.startedAt < 400) return;
		window.clearTimeout(waiting);
		if (!sound.cuts) {
			waiting = window.setTimeout(() => void playSound(id, step), current.endsAt - now);
			return;
		}
		if (context) current.out?.gain.setTargetAtTime(0, context.currentTime, 0.02);
	}
	const mine: NonNullable<typeof current> = { id, startedAt: now, endsAt: now + sound.length * 1000 };
	current = mine;

	const ctx = await wakeUp();
	// Si el permiso ha tardado en llegar, lo que sonaba ya no está pasando
	if (!ctx || performance.now() - now > 500) {
		if (current === mine) current = null;
		return;
	}
	if (current !== mine) return;

	mine.out = start(ctx, sound, step);
}

function start(ctx: AudioContext, sound: Sound, step: number) {
	const out = ctx.createGain();
	out.gain.value = (useSettingsStore.getState().volume / 100) * sound.gain;
	out.connect(ctx.destination);
	if (sound.hasRoom) out.connect(room(ctx));
	sound.draw(ctx, out, ctx.currentTime + 0.02, step);
	return out;
}

/** Milisegundos que le quedan a lo que está sonando, sin contar las cartas de logro */
export function soundEndsIn() {
	return current && current.id !== "achievement" ? Math.max(0, current.endsAt - performance.now()) : 0;
}

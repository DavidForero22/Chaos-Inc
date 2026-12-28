// src/utils/instruments.ts
// Instrumentos simulados con Web Audio para el final de la partida (utils/matchEndSounds.ts).
// `at` es el segundo del contexto en que empiezan.

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** «Eb4» → hercios */
function pitchOf(name: string) {
	const shift = name[1] === "b" ? -1 : name[1] === "#" ? 1 : 0;
	return 440 * 2 ** ((SEMITONES[name[0]] + shift + 12 * (Number(name.at(-1)) + 1) - 69) / 12);
}

/** Volumen que sube en `attack`, se mantiene `hold` y se apaga en `decay` */
function envelope(ctx: BaseAudioContext, out: AudioNode, at: number, volume: number, attack: number, decay: number, hold = 0) {
	const gain = ctx.createGain();
	gain.gain.setValueAtTime(0, at);
	gain.gain.linearRampToValueAtTime(volume, at + attack);
	if (hold) gain.gain.setValueAtTime(volume, at + attack + hold);
	gain.gain.setTargetAtTime(0, at + attack + hold, decay / 5);
	gain.connect(out);
	return gain;
}

function filter(ctx: BaseAudioContext, out: AudioNode, type: BiquadFilterType, hz: number, focus = 0.7, boost = 0) {
	const node = ctx.createBiquadFilter();
	node.type = type;
	node.frequency.value = hz;
	node.Q.value = focus;
	node.gain.value = boost;
	node.connect(out);
	return node;
}

function wave(ctx: BaseAudioContext, out: AudioNode, at: number, hz: number, length: number, type: OscillatorType = "sine") {
	const node = ctx.createOscillator();
	node.type = type;
	node.frequency.setValueAtTime(hz, at);
	node.connect(out);
	node.start(at);
	node.stop(at + length);
	return node;
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseOf(ctx: BaseAudioContext) {
	let buffer = noises.get(ctx);
	if (!buffer) {
		buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
		const data = buffer.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
		noises.set(ctx, buffer);
	}
	return buffer;
}

interface HissOptions {
	type?: BiquadFilterType;
	focus?: number;
	/** Tono al que resbala */
	to?: number;
}

/** Ruido filtrado: roces, clics y golpes secos */
export function hiss(ctx: BaseAudioContext, out: AudioNode, at: number, length: number, volume: number, hz: number, { type = "bandpass", focus = 0.8, to }: HissOptions = {}) {
	const source = ctx.createBufferSource();
	const band = filter(ctx, envelope(ctx, out, at, volume, 0.002, length), type, hz, focus);
	if (to) {
		band.frequency.setValueAtTime(hz, at);
		band.frequency.exponentialRampToValueAtTime(to, at + length);
	}
	source.buffer = noiseOf(ctx);
	source.loop = true;
	source.connect(band);
	source.start(at, Math.random() * 1.5);
	source.stop(at + length * 1.4 + 0.05);
}

/** Golpe grave o clic con tono */
export function thump(ctx: BaseAudioContext, out: AudioNode, at: number, hz: number, length: number, volume: number, { type = "sine", to }: { type?: OscillatorType; to?: number } = {}) {
	const node = wave(ctx, envelope(ctx, out, at, volume, 0.002, length), at, hz, length * 1.6, type);
	if (to) node.frequency.exponentialRampToValueAtTime(to, at + length * 0.7);
}

/** Zumbido de motor */
export function hum(ctx: BaseAudioContext, out: AudioNode, at: number, hz: number, length: number, volume: number) {
	wave(ctx, filter(ctx, envelope(ctx, out, at, volume, 0.01, 0.05, length - 0.03), "lowpass", 420), at, hz, length + 0.06, "triangle");
}

export function vibraphone(ctx: BaseAudioContext, out: AudioNode, at: number, name: string, volume: number, length: number) {
	const hz = pitchOf(name);
	const tremolo = ctx.createGain();
	const depth = ctx.createGain();
	depth.gain.value = 0.16;
	depth.connect(tremolo.gain);
	wave(ctx, depth, at, 5.2, length * 1.6);
	tremolo.connect(out);
	// Cada parcial de la lámina se apaga a su ritmo: los agudos, antes
	for (const [ratio, part, decay] of [[1, 1, length], [3.98, 0.16, length * 0.35], [10.1, 0.04, 0.12]]) {
		wave(ctx, envelope(ctx, tremolo, at, volume * part, 0.0015, decay), at, hz * ratio, decay * 1.6);
	}
}

/** Contrabajo pulsado: un ruido que da vueltas y pierde brillo (Karplus-Strong) */
export function bass(ctx: BaseAudioContext, out: AudioNode, at: number, name: string, volume: number, length: number, brightness = 0.3) {
	const hz = pitchOf(name);
	const rate = ctx.sampleRate;
	const size = Math.ceil(rate * (length + 0.1));
	const period = rate / hz - 0.5;
	const loss = 0.001 ** (1 / (hz * length));
	const buffer = ctx.createBuffer(1, size, rate);
	const data = buffer.getChannelData(0);
	let smooth = 0;
	let peak = 0;
	for (let i = 0; i < size; i++) {
		if (i < period) {
			smooth += brightness * (Math.random() * 2 - 1 - smooth);
			data[i] = smooth;
		} else {
			const back = i - period, j = Math.floor(back), part = back - j;
			const now = data[j] * (1 - part) + data[j + 1] * part;
			const before = j ? data[j - 1] * (1 - part) + data[j] * part : 0;
			data[i] = loss * 0.5 * (now + before);
		}
		peak = Math.max(peak, Math.abs(data[i]));
	}
	for (let i = 0; i < size; i++) data[i] *= Math.min(1, (size - i) / (rate * 0.06)) / peak;

	const source = ctx.createBufferSource();
	const gain = ctx.createGain();
	source.buffer = buffer;
	gain.gain.value = volume;
	gain.connect(out);
	source.connect(filter(ctx, filter(ctx, gain, "peaking", Math.max(220, hz), 1, 4), "lowpass", Math.min(6000, hz * 9)));
	source.start(at);
}

/** Piano eléctrico: unas ondas modulan a otra. `fall`, los cents que se cae al final, como una cinta que se para */
export function electricPiano(ctx: BaseAudioContext, out: AudioNode, at: number, name: string, volume: number, length: number, fall = 0) {
	const hz = pitchOf(name);
	const body = ctx.createGain(), tine = ctx.createGain();
	body.gain.setValueAtTime(hz * 1.1, at);
	body.gain.setTargetAtTime(hz * 0.15, at, 0.18);
	tine.gain.setValueAtTime(hz * 0.9, at);
	tine.gain.setTargetAtTime(0, at, 0.035);

	const carrier = wave(ctx, envelope(ctx, out, at, volume, 0.004, length), at, hz, length * 1.6);
	const modulator = wave(ctx, body, at, hz, length * 1.6);
	wave(ctx, tine, at, hz * 7, 0.4);
	body.connect(carrier.frequency);
	tine.connect(carrier.frequency);
	if (!fall) return;
	for (const { detune } of [carrier, modulator]) {
		detune.setValueAtTime(0, at + 0.25);
		detune.linearRampToValueAtTime(fall, at + length);
	}
}

/** Trompeta con sordina: dos sierras y un filtro que se abre al soplar */
export function mutedTrumpet(ctx: BaseAudioContext, out: AudioNode, at: number, name: string, volume: number, length: number) {
	const hz = pitchOf(name), open = hz * 7;
	const gain = ctx.createGain();
	gain.gain.setValueAtTime(0, at);
	gain.gain.linearRampToValueAtTime(volume, at + 0.025);
	gain.gain.linearRampToValueAtTime(volume * 0.78, at + 0.09);
	gain.gain.setValueAtTime(volume * 0.78, at + Math.max(0.09, length - 0.06));
	gain.gain.linearRampToValueAtTime(0, at + length);
	gain.connect(filter(ctx, filter(ctx, out, "highpass", 420), "peaking", 1700, 1.6, 11));

	const breath = filter(ctx, gain, "lowpass", 300, 0.8);
	breath.frequency.setValueAtTime(hz * 1.2, at);
	breath.frequency.linearRampToValueAtTime(Math.min(9000, open), at + 0.045);
	breath.frequency.setTargetAtTime(open * 0.62, at + 0.06, 0.12);

	const vibrato = ctx.createGain();
	vibrato.gain.setValueAtTime(0, at + Math.min(0.18, length * 0.5));
	vibrato.gain.linearRampToValueAtTime(length > 0.45 ? 13 : 0, at + Math.min(length, 0.5));
	wave(ctx, vibrato, at, 5.4, length);
	for (const cents of [-5, 5]) {
		const reed = wave(ctx, breath, at, hz, length + 0.02, "sawtooth");
		reed.detune.setValueAtTime(cents - 35, at);
		reed.detune.linearRampToValueAtTime(cents, at + 0.04);
		vibrato.connect(reed.detune);
	}
}

const rooms = new WeakMap<BaseAudioContext, AudioNode>();

/** El eco de una sala pequeña, uno para todos */
export function room(ctx: BaseAudioContext) {
	let send = rooms.get(ctx);
	if (!send) {
		const size = Math.floor(ctx.sampleRate * 0.8);
		const echo = ctx.createBuffer(2, size, ctx.sampleRate);
		for (const channel of [0, 1]) {
			const data = echo.getChannelData(channel);
			let smooth = 0;
			for (let i = 0; i < size; i++) {
				smooth += 0.35 * (Math.random() * 2 - 1 - smooth);
				data[i] = smooth * Math.exp((-i / ctx.sampleRate) * 7.5);
			}
		}
		const walls = ctx.createConvolver();
		const level = ctx.createGain();
		walls.buffer = echo;
		level.gain.value = 0.16;
		level.connect(walls).connect(ctx.destination);
		rooms.set(ctx, (send = level));
	}
	return send;
}

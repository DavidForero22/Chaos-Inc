// src/components/game/animations/moments.ts
// Quedarse fuera de la partida: se pone rojo de ira, explota y se queda con cara de muerto.

import { playSound } from "../../../utils/sounds";
import { blast, gearSvg } from "../../character/gear";
import { rnd } from "../../../intro/stage";
import type { Actor } from "./actor";
import { nudge, shake, type SceneTools } from "./effects";
import type { Scene } from "./scenes";
import { createTimeline, IN, LINEAR, OUT, SOFT, type Frame, type Timeline } from "./timeline";

/** El rojo llega a la frente, pita, revienta y el humo se va */
const DEATH = { red: 950, whistle: 700, brace: 1330, blast: 1450, end: 3000 };

/** Hasta dónde llega una cabeza con el pelo corto, en las medidas del personaje */
const SHORT_TOP = 72;

/** Tiembla en el sitio, cada vez un poco más: empieza y acaba quieto */
const simmer = (ms: number, force: number): Frame[] => {
	const count = Math.round(ms / 45);
	return Array.from({ length: count + 1 }, (_, i) => ({ x: i === count ? 0 : (i % 2 ? 1 : -1) * force * (i / count) ** 1.5 }));
};

/** El humo de las orejas: sale hacia los lados, frena y sube */
function earSteam(line: Timeline, actor: Actor, from: number, to: number) {
	const { u, arms: { ear } } = actor;
	for (let at = from, i = 0; at < to; at += 75, i++) {
		const p = line.measure(at, () => [-1, 1].map((side) => actor.toScreen({ x: 150 + side * ear.x, y: ear.y })));
		// Con más fuerza según se acerca el estallido
		const power = 0.45 + 0.55 * ((at - from) / (to - from));
		[-1, 1].forEach((side, k) => {
			const far = 66 * u * power * (0.85 + rnd(i, k) * 0.3), high = (rnd(i, k + 5) - 0.3) * 22 * u;
			line.fly(gearSvg("puff"), 34 * u * (0.6 + 0.4 * power), at, 620, [
				{ ...p[k], s: 0.25, e: OUT },
				{ x: p[k].x + side * far, y: p[k].y - high, s: 1, r: side * 14, t: 0.45, e: SOFT },
				{ x: p[k].x + side * far * 1.1, y: p[k].y - high - 38 * u, s: 1.3, r: side * 24, o: 0 },
			]);
		});
	}
}

/** El estallido: un fogonazo y una bola de humo que tapa la cara, se abre y sube. Crece con los gorros y los peinados altos */
function explode(line: Timeline, actor: Actor, at: number) {
	const tall = Math.max(0, SHORT_TOP - actor.top), grow = 1 + tall / 320, { u } = actor;
	const p = line.measure(at, () => actor.toScreen({ x: 150, y: 200 - tall * 0.42 }));
	line.play(line.sprite(blast, 250 * u * grow, 3), at, 260, [{ ...p, s: 0.35, e: OUT }, { ...p, s: 1, t: 0.4 }, { ...p, s: 1.06, t: 0.6 }, { ...p, s: 1.12, o: 0 }]);
	// Las de dentro duran más: cuando se apartan ya está la cara nueva
	for (let i = 0; i < 17; i++) {
		const isInner = i < 6, count = isInner ? 6 : 11;
		const a = ((i + rnd(i, 1) * 0.5) / count) * Math.PI * 2, far = (isInner ? 34 : 92) * u * grow * (0.85 + rnd(i, 2) * 0.35);
		const x = p.x + Math.cos(a) * far, y = p.y + Math.sin(a) * (far * 0.85 + tall * 0.3 * u), turn = (rnd(i, 3) - 0.5) * 50;
		line.fly(gearSvg("puff"), (isInner ? 98 : 62) * u * grow, at + 30, (isInner ? 1050 : 800) + rnd(i, 4) * 260, [
			{ ...p, s: 0.3, e: OUT },
			{ x, y, s: 1, r: turn, t: 0.28, e: SOFT },
			{ x: x + Math.cos(a) * 26 * u, y: y - 64 * u, s: 1.25, r: turn * 1.6, o: 0 },
		], { layer: 2 });
	}
	shake(line, at, 5 * u, 260);
	nudge(line, actor, at, 6);
}

/** Lo que queda: un hilo de humo que sale de lo más alto de la cabeza */
function smoulder(line: Timeline, actor: Actor, at: number) {
	const { u } = actor;
	for (let i = 0; i < 5; i++) {
		const start = at + i * 170, p = line.measure(start, () => actor.toScreen({ x: 150 + [-7, 6, -2, 8, -5][i], y: actor.top + 4 })), way = i % 2 ? 1 : -1;
		line.fly(gearSvg("puff"), 24 * u, start, 820, [{ ...p, s: 0.3, o: 0 }, { x: p.x + way * 5 * u, y: p.y - 24 * u, s: 0.8, o: 0.9, t: 0.35 }, { x: p.x - way * 4 * u, y: p.y - 66 * u, s: 1.2, o: 0 }], { ease: LINEAR });
	}
}

export function deathScene(tools: SceneTools, ids: string[]): Scene | null {
	const cast = ids.flatMap((id) => tools.actor(id) ?? []);
	if (!cast.length) return null;
	const line = createTimeline(tools.stage, tools.face);
	const { red, whistle, brace, blast: bang, end } = DEATH, seen = bang + 110;
	for (const actor of cast) {
		actor.bringToFront();
		line.face(actor, 0, "rabia");
		line.play(actor.heat, 80, red - 80, [{ o: 0 }, { o: 1 }], { ease: SOFT, hold: true });
		line.play(actor.heat, seen, 1, [{}, {}]);
		line.play(actor.body, 0, brace, simmer(brace, 2.2));
		// La presión le hincha la cabeza poco a poco
		line.play(actor.head, 500, bang - 500, [{}, { s: 1.12 }], { ease: IN, hold: true });
		line.play(actor.head, bang, 1, [{}, {}]);
		earSteam(line, actor, whistle, bang - 40);

		// Se encoge un instante, revienta detrás del humo y se queda sentado
		line.play(actor.body, brace, bang - brace, [{}, { y: 5, sx: 1.03, sy: 0.96 }], { ease: SOFT, hold: true });
		explode(line, actor, bang);
		line.cue(seen, () => tools.reveal(actor.id));
		line.face(actor, seen, "despedido");
		line.play(actor.body, bang, 900, [{ y: 5, sx: 1.03, sy: 0.96, e: OUT }, { y: 16, sx: 1.05, sy: 0.93, t: 0.2, e: SOFT }, { y: 16, sx: 1.05, sy: 0.93, t: 0.35, e: SOFT }, {}]);
		smoulder(line, actor, bang + 640);
	}
	line.cue(0, () => void playSound("boil"));
	line.cue(whistle - 60, () => void playSound("whistle"));
	line.cue(bang - 20, () => void playSound("burst"));
	return { length: end, draw: line.draw, cues: line.cues };
}

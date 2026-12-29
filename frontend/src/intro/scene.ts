// src/intro/scene.ts
// La pelea: seis empleados chocan, se forma la nube, asoman cosas por turnos, la nube
// estalla y aparece el título. A su C, que es la del logotipo, le arde la mecha: explota, se lleva
// las demás letras y, mientras el humo deja paso a la web, vuela hasta su sitio en el menú.
// Cada fotograma se calcula entero a partir del tiempo, sin guardar nada del anterior.

import { bareArm, burst, CAST, face, glove, holding, leg, person, PROPS, STAR } from "./drawings";
import { BOX, flash, logoLetter } from "./logo";
import type { Landing } from "./logo";
import { CAP, clamp, easeOut, inEnglish, key, layer, rnd, shake, smoke, TAU, title } from "./stage";
import type { Letter, Puff } from "./stage";

/** Segundos de la escena. El tramo LOOP se repite hasta que la web está lista */
export const BLAST = 2.55;
export const LOOP = [1.05, 2.05] as const;
/** La C del título explota */
export const BOOM = 4.35;
export const TITLE_END = BOOM + 0.14;
/** El título entero y con la mecha encendida, para quien tiene «reducir movimiento» */
export const TITLE_STILL = 3.7;
/** Segundos del humo final: en COVERED no se ve nada debajo */
export const COVERED = 0.52;
/** La C toca el menú en LANDED, y en EXIT ya ha terminado de botar */
export const LANDED = COVERED + 0.62;
export const EXIT = LANDED + 0.22;

const FIRST_HIT = 0.6;
const AIR: (keyof typeof PROPS)[] = ["taza", "platano", "folio", "pato", "grapa", "pollo", "pez", "folio", "bomba", "silla", "telefono", "rosquilla", "calavera", "teclado", "corbata", "cactus", "billete", "desatascador", "folio", "reloj", "zapato", "billete"];
const GAP = 0.082, LIFE = GAP * AIR.length;

export function createFight(world: HTMLElement, W: number, H: number, sharpness: number) {
	const wide = W > H, cx = W / 2, cy = H * (wide ? 0.58 : 0.5), ground = H * (wide ? 0.88 : 0.72);
	/** Radio de la nube, altura de las personas y tamaño de lo demás */
	const R = wide ? 172 : 165, tall = wide ? 420 : 430, small = wide ? 1 : 0.92;

	const cam = document.createElement("div");
	cam.style.cssText = `width:${W}px;height:${H}px;transform-origin:50% 55%`;
	world.append(cam);

	// La pared sobra por los cuatro lados para que las sacudidas no enseñen el borde
	const floor = ground;
	layer(cam, "", W + 120, H + 120, 0, 0, `background:linear-gradient(#a9c0c6 0 ${floor}px,#14100f 0 ${floor + 5}px,#5f7378 0)`).put(-60, -60);
	const size = Math.hypot(W, H) * 1.1;
	const rays = layer(cam, "", size, size, 0.5, 0.5, "border-radius:50%;background:repeating-conic-gradient(#f6c62f 0 10deg,#ffe07a 10deg 20deg)");

	// Lo que asoma: ángulo en horizontal, en vertical, escala, primera vez y segundos que está fuera.
	// Van por turnos: cada zona de la nube enseña una cosa, la esconde y después saca otra
	const limbs = ([
		[bareArm(CAST[2]), 2.62, 2.35, 1.15, 0.6, 0.5],
		[leg, 0.55, 0.95, 1.15, 0.62, 0.5],
		[bareArm(CAST[3]), -1.05, -1.15, 1.1, 0.68, 0.48],
		[holding("grapadora", CAST[1]), 3.2, 3.98, 0.82, 0.84, 0.68],
		[holding("motosierra", CAST[4]), -0.06, -1.02, 0.74, 1.12, 0.74],
		[leg, 1.95, 1.75, 1.05, 1.3, 0.5],
		[holding("mazo", CAST[3]), -2.62, -2.5, 1, 1.42, 0.64],
		[glove, 0.6, 0.85, 0.85, 1.56, 0.56],
		[bareArm(CAST[0]), 3.4, 3.3, 1.1, 1.78, 0.5],
		[holding("sarten", CAST[0]), -0.5, -0.35, 0.8, 2.2, 0.7],
	] as const).map(([[art, viewBox], a, b, k, from, len]) => {
		const [, , w, h] = viewBox.split(" ").map(Number);
		return { angle: wide ? a : b, scale: k * small, w, from, len, box: layer(cam, art, w, h, 0, 0.5) };
	});
	const heads = ([
		[face(CAST[0], "agobiado"), -0.98, 2.7, 205, 0.64, 0.6],
		[face(CAST[3], "enfadado"), -0.14, -0.1, 190, 0.98, 0.62],
		[face(CAST[2], "agobiado"), 0.72, 0.62, 200, 1.34, 0.64],
	] as const).map(([art, a, b, s, from, len]) => ({ angle: wide ? a : b, s, from, len, box: layer(cam, art, s, s) }));

	const thrown = [-2.75, -0.4, -2.05, 0.42, -1.15].map((angle, i) => ({ angle, body: person(cam, CAST[i], tall * 0.8, "despedido") }));
	const crew = CAST.map((look) => person(cam, look, tall));
	const drawCloud = smoke(cam, W, H, sharpness);
	const air = AIR.map((name) => {
		const s = (name === "silla" ? 135 : 100) * small;
		return layer(cam, PROPS[name], s, s);
	});
	const bursts = ([
		["¡ZAS!", "WHACK!", "#c8281f", -1.75, 0.95, 255, 0.66],
		["¡PUM!", "BANG!", "#1f5a5e", 1.85, -1.15, -60, 0.98],
		["¡CRAC!", "CRACK!", "#c0562c", 0.35, 1.05, 300, 1.3],
		["¡BONK!", "BONK!", "#6a4c86", -1.8, -1.15, 90, 1.62],
		["¡ÑACA!", "CHOMP!", "#5c7a3f", 1.75, 0.95, 270, 1.9],
	] as const).map(([es, en, color, x, y, yTall, from]) => ({
		x: x * R * (wide ? 1.25 : 0.72),
		y: wide ? y * R : yTall,
		from,
		box: layer(cam, burst(inEnglish() ? en : es, color), wide ? 270 : 250, wide ? 180 : 167),
	}));
	const stars = Array.from({ length: 12 }, () => layer(cam, STAR, wide ? 70 : 60, wide ? 70 : 60));
	const titleBox = document.createElement("div");
	titleBox.style.cssText = "width:0;height:0";
	cam.append(titleBox);
	// Las letras se miden justo antes de usarlas, para dar tiempo a que llegue su fuente
	let letters: Letter[] | null = null;

	const bomb = logoLetter(cam), bang = flash(cam);
	/** La C en el título y lo que mide respecto a su dibujo */
	const logo = { x: 0, y: 0, scale: 1 };

	const drawWipe = smoke(world, W, H, sharpness);
	const survivor = logoLetter(world);
	const step = wide ? 190 : 150, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
	const grid = Array.from({ length: cols * rows }, (_, i) => {
		const row = Math.floor(i / cols);
		return { x: (i % cols) * step + (rnd(i) - 0.5) * 40, y: row * step + (rnd(i, 2) - 0.5) * 40, late: (1 - row / rows) * 0.26 + rnd(i, 4) * 0.08 };
	});

	/** Distancia del centro al borde de la nube en esa dirección */
	const edge = (a: number) => R / Math.hypot(Math.cos(a) / 1.68, Math.sin(a) / 1.3);
	/** 0 dentro de la nube, 1 fuera: sale rápido, aguanta y se vuelve a esconder, cada dos segundos */
	const poke = (T: number, from: number, len: number) => {
		const v = T - from, u = (v % 2) / len;
		return v < 0 || u >= 1 ? 0 : key(u, [0, 0], [0.24, 1, "back"], [0.7, 1], [1, 0]);
	};

	/**
	 * t: segundos de la escena. extra: segundos de espera ya repetidos.
	 * out: segundos desde que empezó el humo final, o -1 si aún no toca.
	 * flies: la C ha llegado a explotar (no se ha saltado antes). to: dónde aterriza.
	 */
	return function render(t: number, extra: number, out: number, flies: boolean, to: Landing | null) {
		const blown = t - BOOM;
		if (blown < 0 || !flies || !letters) survivor.hide();
		else {
			// Sale rebotada al centro, espera flotando si la web no está lista y vuela al menú
			const q = key(blown, [0.04, 0], [0.62, 1, "out"]), u = (out - COVERED) / (LANDED - COVERED);
			const x = logo.x + (cx - logo.x) * q, y = logo.y + (H / 2 - logo.y) * q + Math.sin(Math.max(0, blown - 0.62) * 5) * 8;
			const size = logo.scale * (1.2 - 0.25 * q);
			survivor.scorch(1 - key(u, [1, 0], [1.3, 1]));
			if (u <= 0) survivor.put(x, y, q * 372, size);
			else if (to) survivor.fly(u, x, y, size, -348, to);
			else survivor.put(x, y + u * u * H, u * 200, size);
		}
		drawWipe(out < 0 ? [] : grid.map(({ x, y, late }): Puff => [
			x,
			y - key(out, [0.5, 0], [1.2, 90]),
			step * 1.05 * key(out, [late, 0], [0.22 + late, 1.05, "out"], [0.44 + late * 0.8, 1], [0.92 + late * 0.8, 0]),
		]));
		cam.style.display = out >= COVERED ? "none" : "";
		if (out >= COVERED) return;

		// T es el reloj de la pelea: sigue corriendo aunque la escena repita el tramo de espera
		const T = t + extra, live = key(t, [2.08, 1], [BLAST - 0.06, 0]), after = Math.max(0, t - BLAST);
		const [sx, sy] = shake(t, 0.5, 16), [bx, by] = shake(t, BLAST, 26, 0.45), [kx, ky] = shake(t, BOOM, 28, 0.45);
		const zoom = key(t, [0.45, 1], [0.8, 1.04], [BLAST - 0.35, 1.04], [BLAST - 0.03, 1.1], [BLAST + 0.1, 1, "out"]);
		cam.style.transform = `translate(${sx + bx + kx}px,${sy + by + ky}px) scale(${zoom})`;
		rays.put(cx, H / 2, t * 20, key(t, [BLAST - 0.05, 0], [BLAST + 0.3, 1, "out"]));

		crew.forEach((body, i) => {
			const side = i % 2 ? -1 : 1, j = Math.floor(i / 2), end = 0.46 + j * 0.06;
			const x = key(t, [0, cx - side * (W / 2 + 160 + j * 150)], [end, cx - side * 60, "lin"]);
			const dive = key(t, [end - 0.04, 0], [end + 0.12, 1, "lin"]);
			if (dive >= 1) return body.hide();
			body.run(t * 1700 * side);
			body.put(x, ground + j * 12 - Math.abs(Math.sin(t * 26 + i)) * 16 - dive * (ground - cy - 60), side * (9 + dive * 40), 1 - dive * 0.6);
		});

		const grow = key(t, [0.38, 0], [0.58, 1.2, "out"], [0.74, 1], [2.15, 1], [BLAST - 0.04, 0.6], [BLAST + 0.08, 1.6, "out"], [BLAST + 0.45, 2.1, "out"]);
		const thin = key(t, [BLAST, 1], [BLAST + 0.62, 0, "in"]), busy = t > 0.6 ? live : 0;
		const X = cx + busy * Math.sin(T * TAU * 6) * 7;
		const Y = cy + busy * Math.cos(T * TAU * 5) * 6 - key(t, [BLAST - 0.3, 0], [BLAST, cy - H / 2]);
		const puffs: Puff[] = [];
		if (grow > 0.02 && thin > 0) {
			for (let i = 0; i < 13; i++) {
				const a = (i / 13) * TAU + Math.sin(TAU * (T + i * 0.31)) * 0.13;
				const d = R * grow * (0.98 + 0.1 * Math.sin(TAU * (2 * T + i * 0.23))) * (1 + (1 - thin) * 1.5);
				puffs.push([X + Math.cos(a) * d * 1.2, Y + Math.sin(a) * d * 0.82, R * Math.min(grow, 1.3) * (0.52 + 0.1 * Math.sin(TAU * (2 * T + i * 0.41))) * thin]);
			}
			for (let i = 0; i < 5; i++) {
				const a = (i / 5) * TAU;
				puffs.push([X + Math.cos(a) * R * 0.55 * grow, Y + Math.sin(a) * R * 0.36 * grow, R * 0.75 * Math.min(grow, 1.3) * thin]);
			}
		}
		drawCloud(puffs);

		for (const { angle, scale, w, from, len, box } of limbs) {
			const e = poke(T, from, len) * live;
			if (e < 0.01) { box.hide(); continue; }
			// En cada vuelta sale por un sitio algo distinto
			const lap = Math.floor((T - from) / 2), a = angle + (lap ? (rnd(lap, w) - 0.5) * 0.35 : 0), saw = w > 460;
			const s = scale * (0.25 + 0.75 * clamp(e)), d = R * 0.1 + (edge(a) - 46 - R * 0.1) * e;
			box.put(X + Math.cos(a) * d, Y + Math.sin(a) * d, (a * 180) / Math.PI + Math.sin(T * (saw ? 130 : 45)) * (saw ? 2.5 : 4), s, Math.cos(a) < 0 ? -s : s);
		}
		for (const { angle, s, from, len, box } of heads) {
			const e = poke(T, from, len) * live;
			if (e < 0.01) { box.hide(); continue; }
			const d = (edge(angle - Math.PI / 2) + s * 0.2) * e;
			box.put(X + Math.sin(angle) * d, Y - Math.cos(angle) * d, angle * 40 + Math.sin(T * 38) * 5, small * (0.3 + 0.7 * clamp(e)));
		}

		// Cada objeto nace pequeño dentro de la nube, vuela y se desvanece poco a poco
		const last = Math.floor((T - FIRST_HIT) / GAP), n = AIR.length;
		air.forEach((box, i) => {
			const k = last - ((((last - i) % n) + n) % n), born = FIRST_HIT + k * GAP, v = T - born;
			if (k < 0 || v < 0 || born - extra > 2.2) return box.hide();
			const a = -Math.PI / 2 + (rnd(k, 5) - 0.5) * 3.5, d = R * 0.5 + (330 + rnd(k, 6) * 260) * v + after * 900;
			box.put(
				X + Math.cos(a) * d * (wide ? 1.35 : 0.8),
				Y + Math.sin(a) * d * (wide ? 0.85 : 1.3) + 420 * v * v,
				v * (rnd(k, 7) - 0.5) * 700,
				key(v, [0, 0.1], [0.16, 1, "back"]),
				undefined,
				key(v, [LIFE * 0.4, 1], [LIFE, 0, "lin"]) * key(after, [0, 1], [0.5, 0, "lin"]),
			);
		});
		for (const { x, y, from, box } of bursts) {
			const v = T - from;
			box.put(cx + x, cy + y, x * 0.03, v < 0 ? 0 : key(v % 1.6, [0, 0], [0.1, 1.15, "out"], [0.17, 1], [0.42, 1], [0.62, 0, "in"]) * live);
		}

		// El estallido: los personajes salen volando hasta fuera de la pantalla
		thrown.forEach(({ angle, body }, i) => {
			const u = after / 0.62, d = (Math.hypot(W, H) / 2 + 460) * easeOut(clamp(u));
			if (u <= 0 || u >= 1) return body.hide();
			body.put(cx + Math.cos(angle) * d, H / 2 + tall * 0.35 + Math.sin(angle) * d, u * (i % 2 ? 420 : -420), 0.6 + u * 0.5);
		});
		stars.forEach((box, i) => {
			const u = clamp(after / 0.7), a = (i / 12) * TAU + 0.3, d = R * (0.6 + 3.4 * easeOut(u));
			box.put(cx + Math.cos(a) * d * (wide ? 1.4 : 0.9), H / 2 + Math.sin(a) * d * (wide ? 1 : 1.6), u * 300, u ? 1.2 * (1 - u) : 0);
		});

		if (t > BLAST - 0.1 && !letters) {
			letters = title(titleBox, wide ? Math.min(W * 0.65, H * 1.2) : Math.min(W * 0.8, H * 0.65));
			// La C del logotipo es más ancha que la de la fuente: CHAOS se corre un poco para seguir centrado
			const cap = letters[0].size * CAP;
			for (const l of letters.slice(0, 5)) l.x += cap * 0.13;
			letters[0].x -= cap * 0.13;
			logo.x = cx + letters[0].x;
			logo.y = H / 2 - 6 + letters[0].y;
			logo.scale = ((cap / 45) * 64 * 0.97) / BOX;
		}
		letters?.forEach((l, i) => {
			const from = BLAST + 0.22 + i * 0.014, e = Math.max(0, key(t, [from, 0], [from + 0.36, 1, "back"]));
			const x = cx + l.x * e, y = H / 2 - 6 + l.y * e;
			const turn = (1 - e) * (rnd(i) - 0.5) * 420 + (rnd(i, 7) - 0.5) * 8 + Math.sin(t * 5 + i * 1.3) * 1.3;
			if (i === 0) {
				l.hide();
				if (blown >= 0) return bomb.hide();
				// La mecha sale, prende y se consume; al final la C tiembla y se hincha
				bomb.burn(key(t, [3.15, 0], [3.35, 1, "out"], [3.45, 1], [BOOM, 0.04, "lin"]), key(t, [3.33, 0], [3.45, 1, "back"]), t);
				return bomb.put(x + (blown > -0.45 ? Math.sin(t * 120) * 5 : 0), y, turn, logo.scale * e * key(blown, [-0.35, 1], [0, 1.2, "in"]));
			}
			if (blown < 0) return l.put(x, y, turn, e);
			const a = Math.atan2(y - logo.y + 40, x - logo.x), d = 2300 * blown;
			l.put(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + 700 * blown ** 2, turn + blown * 900 * (rnd(i, 3) - 0.5), 1);
		});
		bang(blown, logo.x, logo.y);
	};
}

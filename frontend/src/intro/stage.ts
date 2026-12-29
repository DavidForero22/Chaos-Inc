// src/intro/stage.ts
// Herramientas de la animación de inicio: curvas, capas que se mueven con transform,
// humo en canvas y letras del título. No depende de React para poder arrancar antes que él.

/** La animación empieza antes de que lleguen los textos: sus pocas palabras van aquí */
export const inEnglish = () => document.documentElement.lang === "en";

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Azar repetible: el mismo índice da siempre el mismo valor entre 0 y 1 */
export const rnd = (i: number, k = 1) => {
	const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
	return v - Math.floor(v);
};

const EASE = {
	lin: (x: number) => x,
	in: (x: number) => x ** 3,
	out: (x: number) => 1 - (1 - x) ** 3,
	io: (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2),
	back: (x: number) => 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2,
};
export const easeOut = EASE.out;

type Frame = [time: number, value: number, ease?: keyof typeof EASE];
/** Valor en t entre fotogramas clave. La curva es la que se usa para llegar a ese fotograma */
export function key(t: number, ...frames: Frame[]): number {
	if (t <= frames[0][0]) return frames[0][1];
	for (let i = 1; i < frames.length; i++) {
		const [t0, v0] = frames[i - 1];
		const [t1, v1, ease = "io"] = frames[i];
		if (t <= t1) return v0 + (v1 - v0) * EASE[ease]((t - t0) / (t1 - t0));
	}
	return frames[frames.length - 1][1];
}

export type Layer = {
	el: HTMLDivElement;
	/** Coloca el punto de apoyo en (x, y). Con escala u opacidad 0 no se pinta */
	put: (x: number, y: number, turn?: number, sx?: number, sy?: number, opacity?: number) => void;
	hide: () => void;
};

/** Capa de w x h con su punto de apoyo en (ax, ay), de 0 a 1 */
export function layer(parent: Element, html: string, w: number, h: number, ax = 0.5, ay = 0.5, css = ""): Layer {
	const el = document.createElement("div");
	el.style.cssText = `width:${w}px;height:${h}px;transform-origin:${ax * 100}% ${ay * 100}%;visibility:hidden;${css}`;
	el.innerHTML = html;
	parent.append(el);
	const hide = () => {
		el.style.visibility = "hidden";
	};
	return {
		el,
		hide,
		put(x, y, turn = 0, sx = 1, sy = sx, opacity = 1) {
			if (opacity <= 0 || !sx || !sy) return hide();
			el.style.visibility = "visible";
			el.style.opacity = String(opacity);
			el.style.transform = `translate(${(x - ax * w).toFixed(1)}px,${(y - ay * h).toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
		},
	};
}

/** Sacudida que se apaga sola */
export function shake(t: number, at: number, amp: number, len = 0.35): [number, number] {
	const u = t - at;
	if (u < 0 || u > len) return [0, 0];
	return [Math.sin(u * 95) * amp * (1 - u / len), Math.cos(u * 78) * amp * (1 - u / len)];
}

export type Puff = [x: number, y: number, r: number];
/** Humo: tres pasadas de círculos que juntas parecen una sola nube con su contorno */
export function smoke(parent: Element, W: number, H: number, sharpness: number) {
	const box = layer(parent, "<canvas></canvas>", W, H, 0, 0);
	const canvas = box.el.firstChild as HTMLCanvasElement;
	const g = canvas.getContext("2d")!;
	canvas.width = W * sharpness;
	canvas.height = H * sharpness;
	box.put(0, 0);

	return (puffs: Puff[]) => {
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, canvas.width, canvas.height);
		g.setTransform(sharpness, 0, 0, sharpness, 0, 0);
		const visible = puffs.filter(([, , r]) => r > 2);
		const pass = (fill: string, shape: (p: Puff) => Puff) => {
			g.fillStyle = fill;
			g.beginPath();
			for (const p of visible) {
				const [x, y, r] = shape(p);
				g.moveTo(x + r, y);
				g.arc(x, y, r, 0, TAU);
			}
			g.fill();
		};
		pass("#14100f", ([x, y, r]) => [x + 1.5, y + 1.5, r + 5]);
		pass("#d3c4a3", (p) => p);
		pass("#fbf4e2", ([x, y, r]) => [x - r * 0.1, y - r * 0.13, r * 0.86]);
		g.strokeStyle = "#a8977a";
		g.lineWidth = 4;
		g.lineCap = "round";
		for (const [x, y, r] of visible) {
			if (r <= 40) continue;
			g.beginPath();
			g.arc(x, y, r * 0.72, 0.25, 1.35);
			g.stroke();
		}
	};
}

const FONT = "'Londrina Solid', Impact, sans-serif";
/** Lo que ocupa una mayúscula respecto al tamaño de la letra */
export const CAP = 0.74;
export const TITLE_FONT = `900 100px ${FONT}`;

export type Letter = Layer & { x: number; y: number; size: number };
/** CHAOS y RESOURCES al mismo ancho, letra a letra y centradas en (0, 0) */
export function title(parent: Element, width: number): Letter[] {
	const ruler = document.createElement("canvas").getContext("2d")!;
	ruler.font = TITLE_FONT;
	const rows = ["CHAOS", "RESOURCES"].map((word) => {
		const widths = [...word].map((c) => ruler.measureText(c).width + 3);
		return { word, widths, size: (width / widths.reduce((a, b) => a + b)) * 100 };
	});
	const gap = width * 0.035;
	let y = -((rows[0].size + rows[1].size) * CAP + gap) / 2;
	const letters: Letter[] = [];
	for (const { word, widths, size } of rows) {
		let x = -width / 2;
		[...word].forEach((ch, i) => {
			const w = (widths[i] * size) / 100;
			letters.push({ ...letter(parent, ch, size), x: x + w / 2, y: y + (size * CAP) / 2, size });
			x += w;
		});
		y += size * CAP + gap;
	}
	return letters;
}

function letter(parent: Element, ch: string, size: number): Layer {
	const base = size / 2 + (size * CAP) / 2;
	const text = (y: number, paint: string) =>
		`<text x="${size / 2}" y="${y}" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="${size}" ${paint}>${ch}</text>`;
	const ink = `fill="#14100f" stroke="#14100f" stroke-width="${size * 0.075}"`;
	return layer(parent, svg(`0 0 ${size} ${size}`, text(base + size * 0.05, ink) + text(base, ink) + text(base, 'fill="#fffdf6" stroke="none"')), size, size);
}

export const svg = (viewBox: string, body: string) =>
	`<svg viewBox="${viewBox}" stroke="#14100f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</svg>`;

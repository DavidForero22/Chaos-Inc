// src/components/game/animations/actor.ts
// Un personaje de la mesa que actúa: se inclina, se agacha, gira la cabeza y mueve los brazos. El dibujo de
// reposo no se toca; al terminar, `reset` lo deja como estaba.

import { drawArms, drawCharacter, faceView, type Arms, type Side } from "../../character/draw";
import { INK } from "../../character/paint";
import { toLook, type CharacterLook, type Mood } from "../../character/pieces";
import { VIEWS } from "../../character/views";
import { limbAt, limbMarkup, limbTransforms, type Joints, type Point } from "../../character/limbs";
import { STILL, type Target, type Values } from "./timeline";

const [VIEW_X, VIEW_Y, VIEW_WIDTH, VIEW_HEIGHT] = VIEWS.table.split(" ").map(Number);
/** Sobre este punto gira el cuerpo: la cintura, detrás del cartel */
const WAIST: Point = { x: 150, y: 325 };
/** Y sobre este, la cabeza */
const NECK: Point = { x: 150, y: 268 };
const DEG = 180 / Math.PI;

/** Los movimientos del cuerpo se suman. Las distancias, en unidades de la mesa (`u`); los giros, en grados */
export interface Actor {
	id: string;
	isMe: boolean;
	arms: Arms;
	/** Píxeles por unidad del dibujo, y por unidad de la mesa */
	k: number;
	u: number;
	/** Lo que tiene que bajar para que no asome ni el gorro, en unidades de la mesa */
	depth: number;
	/** Lo más alto de su dibujo, con el peinado y el gorro, en las medidas del personaje */
	top: number;
	/** Borde de arriba del cartel (o de tu ficha), en píxeles de pantalla */
	edge: number;
	/** Centro del cartel, donde lleva sus cartas */
	plate: Point & { width: number; height: number };
	/** El cartel, que también se lleva golpes */
	plateElement: HTMLElement;
	/** La cara con el personaje en reposo: adonde se apunta */
	face: Point;
	/** Se levanta un poco para que se le vean los hombros */
	lift: Target;
	/** Asoma o se esconde detrás del cartel */
	seat: Target;
	/** Inclinaciones, botes y estirones */
	body: Target;
	head: Target;
	/** Fogonazo blanco al recibir */
	flash: Target;
	/** Desaparece de su sitio: ya va volando por otro lado */
	vanish: Target;
	/** El rojo que le sube del cuello a la frente: `o`, de 0 a 1 */
	heat: Target;
	/** Mueve un brazo, con lo que lleve en la mano; sin giros, lo devuelve a su sitio */
	limb: (side: Side, joints: Joints | null, grip?: string) => void;
	/** Lo que sujeta contra el pecho, por debajo de los brazos */
	carry: (markup: string, transform?: string) => void;
	/** Quien actúa pasa por delante de los de al lado */
	bringToFront: () => void;
	/** Un punto de su dibujo, en la pantalla */
	toScreen: (p: Point) => Point;
	/** Un punto relativo a su mano, girado con lo que lleva */
	gripToScreen: (side: Side, offset: Point) => Point;
	reset: () => void;
}

interface ActorParts {
	id: string;
	isMe: boolean;
	look: CharacterLook | null;
	/** Con qué cara se le pintan los brazos: los de un furioso son rojos */
	mood?: Mood;
	/** Lo que se mueve: contiene el dibujo y la capa de los brazos */
	body: HTMLElement;
	/** Lo que lo tapa: el cartel o tu ficha */
	plate: HTMLElement;
}


export function createActor({ id, isMe, look, mood, body, plate: plateElement }: ActorParts): Actor | null {
	const figure = body.querySelector<SVGSVGElement>("svg:not([data-limbs])");
	const layer = body.querySelector<SVGSVGElement>("svg[data-limbs]");
	const box = figure?.getBoundingClientRect();
	if (!figure || !layer || !box?.width) return null;

	const pieces = toLook(look);
	const arms = drawArms({ ...pieces, mood: mood ?? pieces.mood });
	const cover = plateElement.getBoundingClientRect();
	const k = box.width / VIEW_WIDTH, u = box.width / 176;
	const frame = body.getBoundingClientRect();
	const waist: Point = { x: box.left + (WAIST.x - VIEW_X) * k, y: box.top + (WAIST.y - VIEW_Y) * k };
	const edgeY = VIEW_Y + (cover.top - box.top) / k;
	const top = Number(faceView(pieces).split(" ")[1]);
	const depth = Math.max(200, ((edgeY - top + 8) * k) / u);

	layer.innerHTML = `<defs>${arms.defs}</defs><g data-limb="body"></g>`
		+ (["left", "right"] as const).map((side) => `<g data-limb="${side}" display="none">${limbMarkup(arms, side)}</g>`).join("");
	for (const [name, value] of [["stroke", INK], ["stroke-width", "4.4"], ["fill", "none"], ["stroke-linejoin", "round"], ["stroke-linecap", "round"]]) layer.setAttribute(name, value);
	body.style.transformOrigin = `${waist.x - frame.left}px ${waist.y - frame.top}px`;

	/** El mismo dibujo en rojo, encima; se va descubriendo desde el cuello */
	let hot: SVGSVGElement | null = null;
	const figures = () => (hot ? [figure, hot] : [figure]);

	const moves = { lift: STILL, seat: STILL, body: STILL } as Record<"lift" | "seat" | "body", Values>;
	const now = () => {
		const { lift, seat, body: lean } = moves;
		return { x: (lift.x + seat.x + lean.x) * u, y: (lift.y + seat.y + lean.y) * u, r: lean.r + seat.r, sx: seat.sx * lean.sx, sy: seat.sy * lean.sy };
	};
	const apply = () => {
		const { x, y, r, sx, sy } = now();
		body.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
	};
	const mover = (name: keyof typeof moves): Target => ({
		set(values) {
			moves[name] = values;
			apply();
		},
		clear() {
			if (moves[name] === STILL) return;
			moves[name] = STILL;
			apply();
		},
	});

	const group = (name: Side | "body") => layer.querySelector<SVGGElement>(`[data-limb="${name}"]`)!;
	const raised = new Set<Side>();
	/** Dónde está cada mano y cuánto gira lo que lleva */
	const hands: Partial<Record<Side, Point & { turn: number }>> = {};
	const put = (g: SVGGElement, markup: string, transform: string) => {
		if (g.dataset.markup !== markup) {
			g.dataset.markup = markup;
			g.innerHTML = markup;
		}
		g.setAttribute("transform", transform);
	};
	const toScreen = (p: Point): Point => {
		const { x, y, r, sx, sy } = now(), a = r / DEG;
		const dx = (p.x - WAIST.x) * k * sx, dy = (p.y - WAIST.y) * k * sy;
		return { x: waist.x + x + dx * Math.cos(a) - dy * Math.sin(a), y: waist.y + y + dx * Math.sin(a) + dy * Math.cos(a) };
	};
	/** La tarjeta del rival o tu personaje, que son quienes se ordenan entre sí */
	const seat = body.closest<HTMLElement>("li");

	return {
		id,
		isMe,
		arms,
		k,
		u,
		depth,
		top,
		edge: cover.top,
		plate: { x: cover.left + cover.width / 2, y: cover.top + cover.height / 2, width: cover.width, height: cover.height },
		plateElement,
		face: { x: box.left + box.width / 2, y: cover.top - 62 * u },
		lift: mover("lift"),
		seat: mover("seat"),
		body: mover("body"),
		head: {
			// Al cambiar de cara se vuelve a pintar: hay que buscarla cada vez
			set: ({ x, y, r, sx, sy }) =>
				body.querySelectorAll("[data-head]").forEach((g) => g.setAttribute("transform", `translate(${NECK.x + x} ${NECK.y + y}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-NECK.x} ${-NECK.y})`)),
			clear: () => body.querySelectorAll("[data-head][transform]").forEach((g) => g.removeAttribute("transform")),
		},
		flash: {
			set: () => void (body.style.filter = "brightness(6) saturate(0)"),
			clear: () => void (body.style.filter &&= ""),
		},
		vanish: {
			set: () => void (body.style.visibility = "hidden"),
			clear: () => void (body.style.visibility &&= ""),
		},
		heat: {
			set({ o }) {
				if (!hot) {
					hot = figure.cloneNode(false) as SVGSVGElement;
					hot.innerHTML = drawCharacter({ ...pieces, mood: "furioso" }, "split");
					figure.after(hot);
				}
				hot.dataset.raised = figure.dataset.raised ?? "";
				// La barbilla queda a 118 del borde de abajo del dibujo
				const line = ((90 + (VIEW_HEIGHT - 60) * o) / VIEW_HEIGHT) * 100;
				hot.style.maskImage = `linear-gradient(to top, black ${line.toFixed(1)}%, transparent ${(line + 7).toFixed(1)}%)`;
			},
			clear() {
				hot?.remove();
				hot = null;
			},
		},
		limb(side, joints, grip = "") {
			const g = group(side);
			// El brazo de reposo se esconde mientras se mueve este
			if (joints) raised.add(side);
			else if (!raised.delete(side)) return;
			for (const one of figures()) one.dataset.raised = [...raised].join(" ");
			g.setAttribute("display", joints ? "inline" : "none");
			// Sus pasivas se apartan mientras mueve los brazos: van por delante y se los taparían
			seat?.toggleAttribute("data-acting", raised.size > 0);
			if (!joints) return;
			const limb = limbAt(side, joints);
			const { joint, upper, fore } = limbTransforms(side, limb);
			g.querySelector("[data-joint]")!.setAttribute("transform", joint);
			g.querySelector("[data-upper]")!.setAttribute("transform", upper);
			g.querySelector("[data-fore]")!.setAttribute("transform", fore);
			const turn = joints[0] + joints[1] + joints[2];
			hands[side] = { ...limb.hand, turn };
			put(g.querySelector<SVGGElement>("[data-grip]")!, grip, `translate(${limb.hand.x.toFixed(2)} ${limb.hand.y.toFixed(2)}) rotate(${turn.toFixed(2)})`);
		},
		carry: (markup, transform = "") => put(group("body"), markup, transform),
		bringToFront: () => void (seat && (seat.style.zIndex = "30")),
		toScreen,
		gripToScreen(side, offset) {
			const hand = hands[side] ?? { x: WAIST.x, y: WAIST.y, turn: 0 }, a = hand.turn / DEG;
			return toScreen({ x: hand.x + offset.x * Math.cos(a) - offset.y * Math.sin(a), y: hand.y + offset.x * Math.sin(a) + offset.y * Math.cos(a) });
		},
		reset() {
			body.style.transform = "";
			body.style.transformOrigin = "";
			body.style.filter = "";
			body.style.visibility = "";
			if (seat) seat.style.zIndex = "";
			seat?.removeAttribute("data-acting");
			hot?.remove();
			body.querySelectorAll("[data-head][transform]").forEach((g) => g.removeAttribute("transform"));
			delete figure.dataset.raised;
			layer.replaceChildren();
		},
	};
}

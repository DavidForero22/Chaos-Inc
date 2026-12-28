// src/components/game/animations/actor.ts
// Un personaje de la mesa que actúa: se inclina, se agacha y mueve los brazos. El dibujo de reposo no se
// toca; al terminar, `reset` lo deja como estaba.

import { drawArms, faceView, type Arms, type Side } from "../../character/draw";
import { INK } from "../../character/paint";
import { toLook, type CharacterLook } from "../../character/pieces";
import { VIEWS } from "../../character/views";
import { limbMarkup, limbTransforms, reach, type Limb, type Point } from "../../character/limbs";

const [VIEW_X, VIEW_Y, VIEW_WIDTH] = VIEWS.table.split(" ").map(Number);
/** Sobre este punto gira el cuerpo: la cintura, justo detrás del cartel */
const WAIST: Point = { x: 150, y: 296 };

/** En las medidas del personaje; los giros, en grados */
export interface Pose {
	x?: number;
	y?: number;
	turn?: number;
	sx?: number;
	sy?: number;
}

export interface Actor {
	id: string;
	isMe: boolean;
	arms: Arms;
	/** Píxeles por unidad del dibujo */
	k: number;
	/** Lo que tiene que bajar para que no asome ni el gorro */
	depth: number;
	/** Borde de arriba del cartel (o de tu ficha), en píxeles de pantalla */
	edge: number;
	/** Centro del cartel, donde lleva sus cartas */
	plate: Point;
	pose: (pose: Pose) => void;
	/** Lo esconde detrás de su cartel: 0 es sentado y 1, sin que asome nada */
	sink: (amount: number) => void;
	/** Esconde el brazo de reposo sin poner otro: lo dibuja quien llama */
	hideArm: (side: Side, isHidden: boolean) => void;
	/** Mueve un brazo; sin punto, lo devuelve a su sitio */
	limb: (side: Side, hand: Point | null, elbow?: "out" | "up") => Limb | null;
	/** Lo que lleva en una mano, debajo de los dedos («left», «right») o sobre el cuerpo («body») */
	grip: (where: Side | "body", markup: string, transform?: string) => void;
	toScreen: (p: Point) => Point;
	toBody: (p: Point) => Point;
	reset: () => void;
}

interface ActorParts {
	id: string;
	isMe: boolean;
	look: CharacterLook | null;
	/** Lo que se mueve: contiene el dibujo y la capa de los brazos */
	body: HTMLElement;
	/** Lo que lo tapa: el cartel o tu ficha */
	cover: DOMRect;
	plate: DOMRect;
}

export function createActor({ id, isMe, look, body, cover, plate }: ActorParts): Actor | null {
	const figure = body.querySelector<SVGSVGElement>("svg:not([data-limbs])");
	const layer = body.querySelector<SVGSVGElement>("svg[data-limbs]");
	const box = figure?.getBoundingClientRect();
	if (!figure || !layer || !box?.width) return null;

	const pieces = toLook(look);
	const arms = drawArms(pieces);
	const k = box.width / VIEW_WIDTH;
	const frame = body.getBoundingClientRect();
	const waist: Point = { x: box.left + (WAIST.x - VIEW_X) * k, y: box.top + (WAIST.y - VIEW_Y) * k };
	const edgeY = VIEW_Y + (cover.top - box.top) / k;
	const depth = edgeY - Number(faceView(pieces).split(" ")[1]) + 8;
	let now: Required<Pose> = { x: 0, y: 0, turn: 0, sx: 1, sy: 1 };
	let sunk = 0;

	layer.innerHTML = `<defs>${arms.defs}</defs><g data-limb="body"></g>`
		+ (["left", "right"] as const).map((side) => `<g data-limb="${side}" display="none">${limbMarkup(arms, side)}</g>`).join("");
	layer.setAttribute("stroke", INK);
	layer.setAttribute("stroke-width", "4.4");
	layer.setAttribute("fill", "none");
	layer.setAttribute("stroke-linejoin", "round");
	layer.setAttribute("stroke-linecap", "round");
	body.style.transformOrigin = `${waist.x - frame.left}px ${waist.y - frame.top}px`;

	const group = (name: Side | "body") => layer.querySelector<SVGGElement>(`[data-limb="${name}"]`)!;
	const raised = new Set<Side>();
	const hideArm = (side: Side, isHidden: boolean) => {
		if (isHidden) raised.add(side);
		else raised.delete(side);
		figure.dataset.raised = [...raised].join(" ");
	};
	const apply = () => {
		body.style.transform = `translate(${(now.x * k).toFixed(2)}px, ${((now.y + sunk) * k).toFixed(2)}px) rotate(${now.turn.toFixed(2)}deg) scale(${now.sx.toFixed(3)}, ${now.sy.toFixed(3)})`;
	};

	return {
		id,
		isMe,
		arms,
		k,
		depth,
		edge: cover.top,
		plate: { x: plate.left + plate.width / 2, y: plate.top + plate.height / 2 },
		pose({ x = 0, y = 0, turn = 0, sx = 1, sy = 1 }) {
			now = { x, y, turn, sx, sy };
			apply();
		},
		sink(amount) {
			sunk = amount * depth;
			apply();
		},
		hideArm,
		limb(side, hand, elbow) {
			const g = group(side);
			// El brazo de reposo se esconde mientras se mueve este
			hideArm(side, !!hand);
			g.setAttribute("display", hand ? "inline" : "none");
			if (!hand) return null;
			const limb = reach(side, hand, elbow);
			const { joint, upper, fore } = limbTransforms(side, limb);
			g.querySelector("[data-joint]")!.setAttribute("transform", joint);
			g.querySelector("[data-upper]")!.setAttribute("transform", upper);
			g.querySelector("[data-fore]")!.setAttribute("transform", fore);
			return limb;
		},
		grip(where, markup, transform = "") {
			const g = where === "body" ? group("body") : group(where).querySelector<SVGGElement>("[data-grip]")!;
			if (g.dataset.markup !== markup) {
				g.dataset.markup = markup;
				g.innerHTML = markup;
			}
			g.setAttribute("transform", transform);
		},
		toScreen(p) {
			const a = (now.turn * Math.PI) / 180;
			const dx = (p.x - WAIST.x) * k * now.sx, dy = (p.y - WAIST.y) * k * now.sy;
			return {
				x: waist.x + now.x * k + dx * Math.cos(a) - dy * Math.sin(a),
				y: waist.y + (now.y + sunk) * k + dx * Math.sin(a) + dy * Math.cos(a),
			};
		},
		toBody(p) {
			const a = (-now.turn * Math.PI) / 180;
			const dx = p.x - waist.x - now.x * k, dy = p.y - waist.y - (now.y + sunk) * k;
			return {
				x: WAIST.x + (dx * Math.cos(a) - dy * Math.sin(a)) / (k * now.sx),
				y: WAIST.y + (dx * Math.sin(a) + dy * Math.cos(a)) / (k * now.sy),
			};
		},
		reset() {
			body.style.transform = "";
			body.style.transformOrigin = "";
			delete figure.dataset.raised;
			layer.replaceChildren();
		},
	};
}

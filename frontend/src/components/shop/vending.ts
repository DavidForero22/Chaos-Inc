// src/components/shop/vending.ts
// La entrega de la máquina: la moneda entra, el muelle gira, la prenda cae y el personaje da un salto.
// Los sonidos (utils/shopSounds.ts) van con las mismas marcas de tiempo.

import { playSound, stopSounds, type SoundId } from "../../utils/sounds";

/** Lo normal, cuando se engancha y hay que golpear la máquina, y la de las compras grandes */
export type Delivery = "coil" | "jam" | "party";

/** Una de cada doce compras se atasca */
const JAM_CHANCE = 1 / 12;
const PARTY_PRICE = 1200;

export function pickDelivery(price: number, isLast: boolean): Delivery {
	if (isLast || price >= PARTY_PRICE) return "party";
	return Math.random() < JAM_CHANCE ? "jam" : "coil";
}

interface Steps {
	onJam: () => void;
	onLand: () => void;
	/** El personaje se alegra */
	onHop: () => void;
	/** Ha terminado o se ha cortado: siempre se llama una vez */
	onEnd: () => void;
}

const COLOURS = ["--confeti-1", "--confeti-2", "--confeti-3", "--confeti-4", "--confeti-5"];
const PUSHED = "translateY(5px) scale(1.1)";

/** Pone en marcha la entrega de la pieza marcada con data-item y devuelve cómo cortarla */
export function deliver(floor: HTMLElement, id: string, kind: Delivery, steps: Steps): () => void {
	const isQuiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const find = (name: string) => floor.querySelector<HTMLElement>(`[data-${name}]`)!;
	const glass = find("glass"), machine = find("machine"), figure = find("figure");
	const cell = floor.querySelector<HTMLElement>(`[data-item="${id}"]`)!;
	const picture = cell.querySelector<HTMLElement>("[data-picture]")!;

	const timers: number[] = [], animations: Animation[] = [], extras: HTMLElement[] = [];
	const at = (seconds: number, action: () => void) => void timers.push(window.setTimeout(action, seconds * 1000));
	const sound = (seconds: number, name: SoundId, step?: number) => at(seconds, () => void playSound(name, step));
	const move = (el: Element, frames: Keyframe[], from: number, to: number, options: KeyframeAnimationOptions = {}) =>
		void animations.push(el.animate(frames, { delay: from * 1000, duration: (to - from) * 1000, fill: "both", ...options }));

	// Dónde está la pieza y cuánto cae: de ahí sale lo que tarda
	const box = glass.getBoundingClientRect(), start = picture.getBoundingClientRect();
	const x = start.left - box.left - glass.clientLeft, y = start.top - box.top - glass.clientTop;
	const height = Math.max(0, glass.clientHeight - 14 - (y + start.height));
	const fall = 0.2 + Math.sqrt(height) * 0.0165;
	const isJammed = kind === "jam", isParty = kind === "party";
	const turn = 0.4, stop = isJammed ? 1 : 1.1, bangs = isJammed ? [1.75, 2.25] : [];
	const drop = isJammed ? 2.3 : stop, land = drop + fall, end = land + (isParty ? 2.3 : 1.2);

	let isOver = false;
	const finish = (isCut: boolean) => {
		if (isOver) return;
		isOver = true;
		timers.forEach((timer) => window.clearTimeout(timer));
		animations.forEach((animation) => animation.cancel());
		extras.forEach((el) => el.remove());
		picture.style.visibility = "";
		if (isCut) stopSounds();
		steps.onEnd();
	};

	sound(0, "coinSlot");
	sound(turn, "coil");
	if (isJammed) {
		sound(stop, "jam");
		at(stop + 0.15, steps.onJam);
	}
	bangs.forEach((bang, i) => sound(bang, "machineBang", i));
	sound(land, "trayLanding");
	if (isParty) sound(land + 0.25, "shopFanfare");
	at(land + 0.1, steps.onLand);
	at(land + 0.3, steps.onHop);
	at(end, () => finish(false));
	if (isQuiet) return () => finish(true);

	move(find("coin"), [
		{ opacity: 0, transform: "translateY(-26px)", easing: "ease-in" },
		{ opacity: 1, transform: "translateY(-14px)", offset: 0.35 },
		{ opacity: 1, transform: "none", offset: 0.6, easing: "ease-in" },
		{ opacity: 1, transform: "scaleX(0.18)", offset: 0.92 },
		{ opacity: 0, transform: "scaleX(0.05)" },
	], 0, 0.24);

	// Cae una copia, para que pase por delante de las demás baldas
	const piece = picture.cloneNode(true) as HTMLElement;
	piece.removeAttribute("data-picture");
	piece.dataset.falling = "";
	Object.assign(piece.style, { left: `${x}px`, top: `${y}px`, width: `${start.width}px`, height: `${start.height}px` });
	glass.append(piece);
	extras.push(piece);
	picture.style.visibility = "hidden";

	const turns = Math.round((stop - turn) * 8);
	move(cell.querySelector("[data-coil]")!, [{ transform: "none" }, { transform: `translateX(${-14 * turns}px)` }], turn, stop);
	move(piece, [{ transform: "none" }, { transform: PUSHED }], turn, stop, { easing: "ease-in-out" });

	const hanging = "translateY(9px) scale(1.1) rotate(11deg)";
	if (isJammed) {
		move(piece, [
			{ transform: PUSHED },
			{ transform: "translateY(9px) scale(1.1) rotate(15deg)", offset: 0.45 },
			{ transform: "translateY(9px) scale(1.1) rotate(9deg)", offset: 0.75 },
			{ transform: hanging },
		], stop, stop + 0.5, { easing: "ease-out", fill: "forwards" });
		move(piece, [
			{ transform: hanging },
			{ transform: "translateY(12px) scale(1.1) rotate(17deg)", offset: 0.3 },
			{ transform: "translateY(11px) scale(1.1) rotate(10deg)", offset: 0.65 },
			{ transform: hanging },
		], bangs[0], bangs[0] + 0.3, { fill: "forwards" });

		// El personaje está a la derecha de la máquina o, en el móvil, encima
		const isAbove = figure.getBoundingClientRect().bottom <= machine.getBoundingClientRect().top + 20;
		bangs.forEach((bang, i) => {
			const force = i ? 1 : 0.7;
			move(figure, isAbove
				? [
					{ transform: "none", easing: "ease-out" },
					{ transform: "translateY(-10px)", offset: 0.45, easing: "ease-in" },
					{ transform: `translateY(${8 * force}px) scaleY(0.96)`, offset: 0.6, easing: "ease-out" },
					{ transform: "none" },
				]
				: [
					{ transform: "none", easing: "ease-out" },
					{ transform: "translateX(8px) rotate(4deg)", offset: 0.45, easing: "ease-in" },
					{ transform: `translateX(${-46 * force}px) rotate(${-9 * force}deg)`, offset: 0.6, easing: "ease-out" },
					{ transform: "none" },
				], bang - 0.24, bang + 0.16, { fill: "none" });
			move(machine, [
				{ transform: "none" },
				{ transform: `translateX(${-6 * force}px) rotate(${-0.5 * force}deg)` },
				{ transform: `translateX(${4 * force}px) rotate(${0.3 * force}deg)` },
				{ transform: `translateX(${-2 * force}px)` },
				{ transform: "none" },
			], bang, bang + 0.3, { fill: "none" });
		});
	}

	// La caída, con un rebote, y la trampilla que se balancea
	const length = fall + 0.2, floorAt = (lift: number, turned: number) => `translateY(${height - lift}px) scale(1.1) rotate(${turned}deg)`;
	move(piece, [
		{ transform: isJammed ? hanging : PUSHED, easing: "cubic-bezier(0.42, 0, 0.85, 0.6)" },
		{ transform: floorAt(0, isJammed ? 20 : 7), offset: fall / length, easing: "ease-out" },
		{ transform: floorAt(9, 3), offset: (fall + 0.065) / length, easing: "ease-in" },
		{ transform: floorAt(0, 0), offset: (fall + 0.13) / length },
		{ transform: floorAt(0, 0) },
	], drop, drop + length, { fill: "forwards" });
	move(find("flap"), [
		{ transform: "none", easing: "ease-out" },
		{ transform: "rotateX(-38deg)", offset: 0.22, easing: "ease-in" },
		{ transform: "none", offset: 0.5, easing: "ease-out" },
		{ transform: "rotateX(-15deg)", offset: 0.68, easing: "ease-in" },
		{ transform: "none" },
	], land + 0.08, land + 0.55);
	move(piece, [{ opacity: 1 }, { opacity: 0 }], land + 0.9, land + 1.2, { fill: "forwards" });

	move(figure, [
		{ transform: "none", easing: "ease-out" },
		{ transform: "scale(1.03, 0.95)", offset: 0.2, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
		{ transform: "translateY(-24px) scale(0.99, 1.02)", offset: 0.5, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
		{ transform: "none", offset: 0.8, easing: "ease-out" },
		{ transform: "scale(1.02, 0.97)", offset: 0.89 },
		{ transform: "none" },
	], land + 0.3, land + 0.92, { fill: "none", iterations: isParty ? 3 : 1 });

	if (isParty) celebrate(land + 0.25);

	/** Las bombillas corren y salta confeti de lo alto de la máquina */
	function celebrate(from: number) {
		const off = "var(--bombilla)", on = "var(--bombilla-2)";
		find("bulbs").childNodes.forEach((bulb, i) => {
			const wait = from + (i % 3) * 0.12;
			move(bulb as Element, [{ background: off }, { background: on, offset: 0.15 }, { background: on, offset: 0.5 }, { background: off }], wait, wait + 0.36, { iterations: 4 });
		});

		const room = floor.getBoundingClientRect(), top = machine.getBoundingClientRect();
		for (let i = 0; i < 34; i++) {
			const bit = document.createElement("div"), paper = document.createElement("i");
			// Reparto fijo pero desordenado
			const spread = (n: number) => (i * n) % 1;
			const left = top.left - room.left + top.width * spread(0.618), high = top.top - room.top;
			const drift = (spread(0.377) - 0.5) * 120, up = 40 + 60 * spread(0.731);
			const wait = from + 0.12 * spread(0.493), lasts = 1.3 + 0.7 * spread(0.271);
			bit.dataset.confetti = "";
			paper.style.background = `var(${COLOURS[i % COLOURS.length]})`;
			bit.append(paper);
			floor.append(bit);
			extras.push(bit);
			move(bit, [
				{ transform: `translate(${left}px, ${high}px)`, opacity: 1, easing: "cubic-bezier(0.2, 0.7, 0.5, 1)" },
				{ transform: `translate(${left + drift * 0.5}px, ${high - up}px)`, opacity: 1, offset: 0.22, easing: "cubic-bezier(0.5, 0, 0.8, 0.7)" },
				{ transform: `translate(${left + drift}px, ${room.height * 0.85}px)`, opacity: 1, offset: 0.92 },
				{ transform: `translate(${left + drift}px, ${room.height * 0.9}px)`, opacity: 0 },
			], wait, wait + lasts, { fill: "forwards" });
			move(paper, [{ transform: "rotate(0) scaleX(1)" }, { transform: `rotate(${200 + i * 9}deg) scaleX(-1)` }], wait, wait + lasts / 2, { iterations: 2, direction: "alternate" });
		}
	}

	return () => finish(true);
}

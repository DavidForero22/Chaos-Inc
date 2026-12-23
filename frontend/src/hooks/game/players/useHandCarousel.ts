// src/hooks/game/players/useHandCarousel.ts
// Movimiento de la mano: si las cartas no caben se desliza como un carrusel, y se puede
// desplegar entera sobre la mesa. Las cartas son siempre las mismas: solo cambian de sitio.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";

interface Spot {
	x: number;
	y: number;
	width: number;
	/** Fuera de la ventana del carrusel */
	hidden: boolean;
}

const OPEN_MS = 340;
const CLOSE_MS = 250;
const STAGGER_MS = 14;
/** A partir de aquí es arrastrar, no pulsar */
const DRAG_PX = 6;

const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const slotsOf = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>("[data-slot]")];

/** Dónde está ahora mismo cada carta, contando la animación que lleve a medias */
function measure(list: HTMLElement, clipped: boolean): Map<string, Spot> {
	const box = list.getBoundingClientRect();
	return new Map(
		slotsOf(list).map((slot) => {
			const rect = slot.getBoundingClientRect();
			const width = slot.offsetWidth * (parseFloat(getComputedStyle(slot).scale) || 1);
			const x = rect.left + rect.width / 2;
			const hidden = clipped && (x < box.left || x > box.right);
			return [
				slot.dataset.slot!,
				{ x: clipped ? Math.max(box.left, Math.min(box.right, x)) : x, y: rect.top + rect.height / 2, width, hidden },
			];
		}),
	);
}

/** Lo que hay que mover una carta desde su sitio real para que parezca estar en otro */
const shift = (from: Spot, rest: Spot): Keyframe => ({
	translate: `${from.x - rest.x}px ${from.y - rest.y}px`,
	scale: `${from.width / rest.width}`,
	opacity: from.hidden ? 0 : 1,
});

const AT_REST: Keyframe = { translate: "0px 0px", scale: "1", opacity: 1 };

export function useHandCarousel(count: number, stripClass: string) {
	const isOpen = useGameUIStore((state) => state.isHandOpen);
	const zoneRef = useRef<HTMLDivElement>(null);
	const probeRef = useRef<HTMLSpanElement>(null);
	const listRef = useRef<HTMLUListElement>(null);

	const [overflows, setOverflows] = useState(false);
	const [edges, setEdges] = useState({ left: false, right: false });
	/** Sigue desplegada mientras se recoge */
	const [isSpread, setIsSpread] = useState(false);

	const origin = useRef<Map<string, Spot> | null>(null);
	const savedScroll = useRef(0);
	const running = useRef<Animation[]>([]);
	const closeTimer = useRef(0);
	const glide = useRef(0);
	const wasDragged = useRef(false);

	const isStrip = overflows && !isSpread;

	const updateEdges = useCallback(() => {
		const list = listRef.current;
		if (!list) return;
		const left = list.scrollLeft > 4;
		const right = list.scrollLeft < list.scrollWidth - list.clientWidth - 4;
		setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
	}, []);

	// ¿Caben todas a su tamaño?
	useLayoutEffect(() => {
		const zone = zoneRef.current;
		const probe = probeRef.current;
		if (!zone || !probe) return;
		const check = () => {
			setOverflows(count > 1 && probe.getBoundingClientRect().width * count > zone.clientWidth + 1);
			updateEdges();
		};
		check();
		const observer = new ResizeObserver(check);
		observer.observe(zone);
		observer.observe(probe);
		return () => observer.disconnect();
	}, [count, updateEdges]);

	useLayoutEffect(updateEdges, [isStrip, count, updateEdges]);

	const stopMotion = () => {
		window.clearTimeout(closeTimer.current);
		for (const animation of running.current) animation.cancel();
		running.current = [];
	};

	// Desplegar y recoger
	useLayoutEffect(() => {
		const list = listRef.current;
		if (!list) return;

		if (isOpen && !isSpread) {
			savedScroll.current = list.scrollLeft;
			origin.current = measure(list, true);
			setIsSpread(true);
			return;
		}
		if (isOpen || !isSpread) return;

		const now = measure(list, false);
		stopMotion();
		const rest = measure(list, false);

		// Se coloca un instante como carrusel para saber adónde vuelve cada carta
		const spreadClass = list.className;
		list.className = stripClass;
		list.scrollLeft = savedScroll.current;
		const selected = useGameUIStore.getState().selectedCardId;
		const slot = slotsOf(list).find((item) => item.dataset.slot === selected);
		if (slot) list.scrollLeft = slot.offsetLeft - (list.clientWidth - slot.offsetWidth) / 2;
		savedScroll.current = list.scrollLeft;
		const target = measure(list, true);
		list.className = spreadClass;

		if (isCalm()) {
			setIsSpread(false);
			return;
		}
		running.current = slotsOf(list).flatMap((item) => {
			const id = item.dataset.slot!;
			const [a, b, c] = [now.get(id), rest.get(id), target.get(id)];
			if (!a || !b || !c) return [];
			return item.animate([shift(a, b), shift(c, b)], {
				duration: CLOSE_MS,
				easing: "cubic-bezier(0.45, 0, 0.2, 1)",
				fill: "forwards",
			});
		});
		closeTimer.current = window.setTimeout(() => setIsSpread(false), CLOSE_MS);
		// Solo al abrir o cerrar: isSpread cambia como consecuencia
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen]);

	useLayoutEffect(() => {
		const list = listRef.current;
		if (!list) return;

		if (!isSpread) {
			stopMotion();
			list.scrollLeft = savedScroll.current;
			updateEdges();
			return;
		}
		if (!isOpen) return;

		// Si se vuelve a abrir mientras se recogía, sigue desde donde estaba
		const from = origin.current ?? measure(list, false);
		origin.current = null;
		stopMotion();
		if (isCalm()) return;
		const rest = measure(list, false);
		running.current = slotsOf(list).flatMap((item, i) => {
			const id = item.dataset.slot!;
			const [a, b] = [from.get(id), rest.get(id)];
			if (!a || !b) return [];
			return item.animate([shift(a, b), AT_REST], {
				duration: OPEN_MS,
				delay: i * STAGGER_MS,
				easing: "cubic-bezier(0.2, 0.9, 0.25, 1)",
				fill: "backwards",
			});
		});
	}, [isSpread, isOpen, updateEdges]);

	useEffect(
		() => () => {
			window.clearTimeout(closeTimer.current);
			cancelAnimationFrame(glide.current);
		},
		[],
	);

	const page = (direction: 1 | -1) => {
		const list = listRef.current;
		cancelAnimationFrame(glide.current);
		list?.scrollBy({ left: direction * list.clientWidth * 0.75, behavior: isCalm() ? "auto" : "smooth" });
	};

	/** Trae una carta a la vista */
	const reveal = useCallback((id: string) => {
		const list = listRef.current;
		const slot = list && slotsOf(list).find((item) => item.dataset.slot === id);
		if (!list || !slot) return;
		const start = slot.offsetLeft - list.scrollLeft;
		if (start >= 0 && start + slot.offsetWidth <= list.clientWidth) return;
		cancelAnimationFrame(glide.current);
		list.scrollTo({
			left: slot.offsetLeft - (list.clientWidth - slot.offsetWidth) / 2,
			behavior: isCalm() ? "auto" : "smooth",
		});
	}, []);

	// Con el dedo ya desliza el navegador; aquí se arrastra con el ratón
	const onPointerDown = (e: React.PointerEvent) => {
		wasDragged.current = false;
		cancelAnimationFrame(glide.current);
		const list = listRef.current;
		if (!list || !isStrip || e.pointerType !== "mouse" || e.button !== 0) return;

		const startX = e.clientX;
		const startScroll = list.scrollLeft;
		let lastX = startX;
		let lastTime = e.timeStamp;
		let speed = 0;

		const move = (ev: PointerEvent) => {
			if (!wasDragged.current && Math.abs(ev.clientX - startX) < DRAG_PX) return;
			wasDragged.current = true;
			list.dataset.dragging = "";
			list.scrollLeft = startScroll - (ev.clientX - startX);
			const elapsed = Math.max(1, ev.timeStamp - lastTime);
			speed = 0.6 * speed + 0.4 * ((lastX - ev.clientX) / elapsed);
			lastX = ev.clientX;
			lastTime = ev.timeStamp;
		};
		const end = (ev: PointerEvent) => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", end);
			window.removeEventListener("pointercancel", end);
			delete list.dataset.dragging;
			if (!wasDragged.current || isCalm() || ev.timeStamp - lastTime > 60) return;

			// Al soltar sigue un poco, como si resbalara
			let previous = performance.now();
			let position = list.scrollLeft;
			const step = (time: number) => {
				const elapsed = Math.min(40, Math.max(0, time - previous));
				previous = time;
				position += speed * elapsed;
				speed *= 0.995 ** elapsed;
				list.scrollLeft = position;
				if (Math.abs(speed) > 0.03) glide.current = requestAnimationFrame(step);
			};
			glide.current = requestAnimationFrame(step);
		};
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", end);
		window.addEventListener("pointercancel", end);
	};

	/** Soltar el arrastre encima de una carta no la juega */
	const onClickCapture = (e: React.MouseEvent) => {
		if (!wasDragged.current || e.detail === 0) return;
		wasDragged.current = false;
		e.stopPropagation();
		e.preventDefault();
	};

	const onWheel = (e: React.WheelEvent) => {
		const list = listRef.current;
		if (!list || !isStrip || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
		cancelAnimationFrame(glide.current);
		list.scrollLeft += e.deltaY;
	};

	return {
		zoneRef,
		probeRef,
		listRef,
		isOpen,
		isSpread,
		overflows,
		edges,
		page,
		reveal,
		listEvents: { onScroll: updateEdges, onPointerDown, onClickCapture, onWheel },
	};
}

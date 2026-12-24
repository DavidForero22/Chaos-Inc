// src/hooks/ui/useFlipGrid.ts
// Anima una cuadrícula al filtrarla: lo que sigue se desliza a su sitio nuevo, lo que
// se va encoge y se apaga, y lo que llega aparece poco a poco. Cada hijo lleva `data-flip`.

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

const EASE = "cubic-bezier(0.25, 0.8, 0.35, 1)";

interface Snapshot {
	height: number;
	items: Map<string, { x: number; y: number; w: number; h: number; ghost: HTMLElement }>;
}

const cells = (grid: HTMLElement) => [...grid.querySelectorAll<HTMLElement>(":scope > [data-flip]")];

/** `view` es el filtro puesto. Hay que llamar a lo que devuelve justo antes de cambiarlo */
export function useFlipGrid(ref: RefObject<HTMLElement | null>, view: string) {
	const before = useRef<Snapshot | null>(null);
	const running = useRef<Animation[]>([]);
	const ghosts = useRef<HTMLElement[]>([]);

	const stop = useCallback(() => {
		running.current.forEach((a) => a.cancel());
		ghosts.current.forEach((g) => g.remove());
		running.current = [];
		ghosts.current = [];
	}, []);

	const capture = useCallback(() => {
		const grid = ref.current;
		if (!grid || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		// Se mide con la animación anterior aún en marcha: si se cambia deprisa, sigue desde donde iba
		const box = grid.getBoundingClientRect();
		const items: Snapshot["items"] = new Map();
		cells(grid).forEach((el) => {
			const r = el.getBoundingClientRect();
			items.set(el.dataset.flip!, { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, ghost: el.cloneNode(true) as HTMLElement });
		});
		before.current = { height: box.height, items };
	}, [ref]);

	useLayoutEffect(() => {
		const grid = ref.current;
		const old = before.current;
		before.current = null;
		if (!grid || !old) return;
		stop();

		const play = (el: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
			const a = el.animate(frames, { easing: EASE, ...options });
			running.current.push(a);
			return a;
		};

		const box = grid.getBoundingClientRect();
		// Primero se mide todo y luego se anima, para no recalcular la página en cada foto
		const now = cells(grid).map((el) => ({ el, r: el.getBoundingClientRect() }));
		let entering = 0;
		now.forEach(({ el, r }) => {
			const prev = old.items.get(el.dataset.flip!);
			if (prev) {
				old.items.delete(el.dataset.flip!);
				const dx = prev.x - (r.left - box.left);
				const dy = prev.y - (r.top - box.top);
				if (dx || dy) play(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 420 });
			} else {
				play(el, [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], {
					duration: 300,
					delay: 90 + Math.min(entering++ * 14, 240),
					fill: "backwards",
				});
			}
		});

		old.items.forEach(({ x, y, w, h, ghost }) => {
			ghost.removeAttribute("data-flip");
			ghost.setAttribute("aria-hidden", "true");
			ghost.inert = true;
			Object.assign(ghost.style, { position: "absolute", left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, margin: "0" });
			grid.append(ghost);
			ghosts.current.push(ghost);
			play(ghost, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.6)" }], { duration: 220, fill: "forwards" }).onfinish = () => ghost.remove();
		});

		if (old.height !== box.height) play(grid, [{ height: `${old.height}px` }, { height: `${box.height}px` }], { duration: 420 });
	}, [ref, view, stop]);

	useLayoutEffect(() => stop, [stop]);

	return capture;
}

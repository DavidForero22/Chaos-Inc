// src/hooks/ui/useGleam.ts
// Reloj común de los brillos de platino: el marco y la copa destellan a la vez,
// un momento al aparecer y después muy de vez en cuando.

import { useEffect, useRef } from "react";

const FIRST_MS = 900;
const EVERY_MS = 20_000;

const listeners = new Set<() => void>();
let first: ReturnType<typeof setTimeout> | undefined;
let every: ReturnType<typeof setInterval> | undefined;

function gleam() {
	if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
	if (listeners.size === 0) {
		first = setTimeout(gleam, FIRST_MS);
		every = setInterval(gleam, EVERY_MS);
	}
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
		if (listeners.size > 0) return;
		clearTimeout(first);
		clearInterval(every);
	};
}

/** Llama a `onGleam` en cada destello mientras `active` sea cierto */
export function useGleam(onGleam: () => void, active = true) {
	const latest = useRef(onGleam);
	useEffect(() => {
		latest.current = onGleam;
	});

	useEffect(() => {
		if (!active) return;
		return subscribe(() => latest.current());
	}, [active]);
}

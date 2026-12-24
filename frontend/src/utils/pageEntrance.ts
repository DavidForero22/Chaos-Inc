// src/utils/pageEntrance.ts
// Mientras una página se está colocando, los datos que pide esperan: si llegaran a mitad,
// el esqueleto se cambiaría por el contenido con la animación en marcha.

/** Margen por si las animaciones se paran (pestaña oculta): los datos no se quedan esperando */
const MAX_WAIT_MS = 1000;

let entrance: Promise<unknown> = Promise.resolve();

export function trackPageEntrance(animations: Animation[]) {
	entrance = Promise.race([
		Promise.allSettled(animations.map((a) => a.finished)),
		new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
	]);
}

/** Se cumple cuando la página ya está colocada (al momento si no hay ninguna entrando) */
export const pageEntered = () => entrance;

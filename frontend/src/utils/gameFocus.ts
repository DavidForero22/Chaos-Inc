const CHECK_MS = 100;
const WATCH_MS = 1500;

let timer: number | undefined;

function restore() {
	const current = document.activeElement;
	if (current && current !== document.body) return;

	const target =
		document.querySelector<HTMLElement>('[data-card][tabindex="0"]') ??
		document.querySelector<HTMLElement>("[data-end-turn]:not(:disabled)") ??
		document.getElementById("mi-lado");
	target?.focus({ preventScroll: true });
}

/**
 * Tras una acción de la partida, el botón pulsado suele desaparecer y el foco se pierde.
 * Lo devuelve a la primera carta que se pueda jugar y, si no hay, a «Terminar turno» o a tu lado de la mesa.
 * Se vigila un momento porque la mesa cambia cuando responde el servidor, no al pulsar.
 */
export function returnFocusToHand() {
	window.clearInterval(timer);
	const until = Date.now() + WATCH_MS;
	timer = window.setInterval(() => {
		restore();
		if (Date.now() > until) window.clearInterval(timer);
	}, CHECK_MS);
}

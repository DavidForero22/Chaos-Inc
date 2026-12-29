// src/utils/fade.ts
// Funde la página de antes con la de después de un cambio que afecta a toda la pantalla (tema e idioma).
// El navegador guarda una imagen de la de antes y la desvanece sobre la nueva: el fundido está en temas.css.

/**
 * Hace el cambio con un fundido, y termina cuando el cambio está hecho, sin esperar a que acabe de verse.
 * Es inmediato si el navegador no sabe hacerlo o si la persona ha pedido menos movimiento.
 */
export async function fade(change: () => void | Promise<void>, ms: number) {
	const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
	if (isCalm || typeof document.startViewTransition !== "function") return change();

	document.documentElement.style.setProperty("--fundido", `${ms}ms`);
	const transition = document.startViewTransition(change);
	// Se omite si empieza otro o si la pestaña está oculta: el cambio se hace igual
	transition.ready.catch(() => {});
	transition.finished.catch(() => {});
	await transition.updateCallbackDone;
}

/** Lleva el foco al contenido principal: al cambiar de página, al saltar el menú o si desaparece lo que lo tenía */
export function focusContent() {
	document.getElementById("contenido")?.focus({ preventScroll: true });
}

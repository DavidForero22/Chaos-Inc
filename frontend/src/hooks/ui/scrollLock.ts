// src/hooks/ui/scrollLock.ts
// Bloqueo del scroll de fondo compartido: con varias ventanas apiladas, cerrar una
// no lo libera mientras quede otra abierta.

let locks = 0;

export function lockScroll(): () => void {
	locks++;
	document.body.style.overflow = "hidden";
	return () => {
		locks--;
		if (locks === 0) document.body.style.overflow = "";
	};
}

// src/hooks/ui/useDialogFocus.ts
// Foco de un modal: entra al abrir, no se escapa con Tab y vuelve a donde
// estaba al cerrar. Con varios modales, solo manda el de arriba.
// `active` en false lo pausa (p. ej. en una hoja que no bloquea lo de detrás).

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { focusContent } from "../../utils/focusContent.ts";

const FOCUSABLE =
	'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Modales abiertos que retienen el foco; el último es el de arriba */
const stack: object[] = [];

/** Desde dónde se abrió cada modal */
const openers = new WeakMap<Element, HTMLElement | null>();

/** Si lo que abrió el modal estaba en otro que ya se ha cerrado (acceso → registro), sirve lo que abrió aquel */
function findOpener(opener: HTMLElement | null): HTMLElement | null {
	if (!opener || opener.isConnected) return opener;
	for (let el: Element | null = opener; el; el = el.parentElement) {
		if (openers.has(el)) return findOpener(openers.get(el) ?? null);
	}
	return null;
}

function restoreFocus(opener: HTMLElement | null) {
	const target = findOpener(opener);
	target?.focus({ preventScroll: true });
	if (target && document.activeElement === target) return;

	// Se abrió desde un menú que ya está plegado: el foco va al botón que lo despliega
	const menu = target?.closest("[inert][id]");
	const toggle = menu && document.querySelector<HTMLElement>(`[aria-controls="${menu.id}"]`);
	if (toggle?.getClientRects().length) toggle.focus({ preventScroll: true });
	else focusContent();
}

export function useDialogFocus(
	ref: RefObject<HTMLElement | null>,
	active = true,
) {
	// Se mira al dibujar: después, un campo con autoFocus ya se habría llevado el foco
	const [opener] = useState(() => document.activeElement as HTMLElement | null);

	useLayoutEffect(() => {
		const box = ref.current;
		if (box) {
			openers.set(box, opener);
			if (!box.contains(document.activeElement)) box.focus({ preventScroll: true });
		}
		return () => restoreFocus(opener);
	}, [ref, opener]);

	useEffect(() => {
		if (!active) return;

		const token = {};
		stack.push(token);

		const handleKeyDown = (e: KeyboardEvent) => {
			const box = ref.current;
			if (e.key !== "Tab" || !box || stack.at(-1) !== token) return;

			const items = Array.from(
				box.querySelectorAll<HTMLElement>(FOCUSABLE),
			).filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);
			if (items.length === 0) return e.preventDefault();

			const first = items[0];
			const last = items[items.length - 1];
			const current = document.activeElement;
			const outside = current === box || !box.contains(current);

			if (e.shiftKey && (outside || current === first)) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && (outside || current === last)) {
				e.preventDefault();
				first.focus();
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			stack.splice(stack.indexOf(token), 1);
		};
	}, [ref, active]);
}

// src/hooks/ui/useDialogFocus.ts
// Foco de un modal: entra al abrir, no se escapa con Tab y vuelve a donde
// estaba al cerrar. `active` en false lo pausa (p. ej. con otro modal encima).

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
	'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useDialogFocus(
	ref: RefObject<HTMLElement | null>,
	active = true,
) {
	useEffect(() => {
		const previous = document.activeElement as HTMLElement | null;
		ref.current?.focus({ preventScroll: true });
		return () => previous?.focus?.({ preventScroll: true });
	}, [ref]);

	useEffect(() => {
		if (!active) return;

		const handleKeyDown = (e: KeyboardEvent) => {
			const box = ref.current;
			if (e.key !== "Tab" || !box) return;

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
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [ref, active]);
}

// src/components/game/ui/StateNote.tsx
// Un estado de un jugador: al pulsarlo sale un bocadillo que lo explica.

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./StateNote.module.css";
import { t } from "../../../i18n";

interface StateNoteProps {
	title: string;
	hint: string;
	className?: string;
	/** Lo que se ve en el botón; si es un dibujo, el nombre lo pone title */
	children: ReactNode;
}

const MARGIN = 8;

export function StateNote({ title, hint, className = "", children }: StateNoteProps) {
	const [host, setHost] = useState<HTMLElement | null>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const noteRef = useRef<HTMLDivElement>(null);
	const id = useId();
	const isOpen = host !== null;

	// Pegado a su botón y siempre dentro de la pantalla
	useLayoutEffect(() => {
		const button = buttonRef.current;
		const note = noteRef.current;
		if (!isOpen || !button || !note) return;
		const place = () => {
			const at = button.getBoundingClientRect();
			const center = at.left + at.width / 2;
			const left = Math.max(MARGIN, Math.min(window.innerWidth - note.offsetWidth - MARGIN, center - note.offsetWidth / 2));
			const above = at.top - note.offsetHeight - 14;
			const isBelow = above < MARGIN;
			note.style.left = `${left}px`;
			note.style.top = `${isBelow ? at.bottom + 14 : above}px`;
			note.style.setProperty("--punta", `${center - left}px`);
			note.toggleAttribute("data-below", isBelow);
		};
		place();
		window.addEventListener("resize", place);
		return () => window.removeEventListener("resize", place);
	}, [isOpen]);

	useEffect(() => {
		if (!isOpen) return;
		const onPointer = (e: PointerEvent) => {
			if (!buttonRef.current?.contains(e.target as Node)) setHost(null);
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setHost(null);
		};
		document.addEventListener("pointerdown", onPointer);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onPointer);
			document.removeEventListener("keydown", onKey);
		};
	}, [isOpen]);

	return (
		<>
			<button
				ref={buttonRef}
				type="button"
				className={`${styles.button} ${className}`}
				aria-label={t("game:stateNote.queSignifica", { title })}
				aria-expanded={isOpen}
				aria-describedby={isOpen ? id : undefined}
				onClick={(e) => setHost(isOpen ? null : (e.currentTarget.closest("main") ?? document.body))}
			>
				{children}
			</button>
			{host &&
				createPortal(
					<div ref={noteRef} id={id} role="status" className={styles.note}>
						<strong>{title}</strong>
						{hint}
					</div>,
					host,
				)}
		</>
	);
}

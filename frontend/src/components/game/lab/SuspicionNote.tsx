// src/components/game/lab/SuspicionNote.tsx
// Propuesta 7: pósits de sospecha. Notas privadas sobre la ficha de cada rival:
// solo las ves tú y no se envían a nadie. Al caer el rival, el pósit dice si acertaste.

import { useEffect, useRef, useState } from "react";
import type { Opponent } from "../../../types/live-game";
import { useLabStore } from "./simulation";
import styles from "./GameLab.module.css";

const OPTIONS: { key: string; label: string; role?: string }[] = [
	{ key: "union", label: "¿Sindicato?", role: "union" },
	{ key: "intern", label: "¿Becaria?", role: "intern" },
	{ key: "secretary", label: "¿Secretario?", role: "secretary" },
	{ key: "trust", label: "De fiar" },
	{ key: "watch", label: "Ojo con este" },
];

export function SuspicionNote({ player }: { player: Opponent }) {
	const note = useLabStore((s) => s.notes[player.id]);
	const setNote = useLabStore((s) => s.setNote);
	const [open, setOpen] = useState(false);
	const boxRef = useRef<HTMLDivElement>(null);

	// Cerrar al pulsar fuera o con Escape
	useEffect(() => {
		if (!open) return;
		const onDown = (e: PointerEvent) => {
			if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
		};
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
		document.addEventListener("pointerdown", onDown);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onDown);
			document.removeEventListener("keydown", onKey);
		};
	}, [open]);

	// Al Jefe se le ve el rol desde el principio: no hace falta sospechar
	if (player.role === "boss") return null;

	const option = OPTIONS.find((o) => o.key === note);
	const revealed = player.is_dead && player.role !== "hidden";
	const verdict =
		revealed && option?.role ? (option.role === player.role ? "Acertaste" : "Fallaste") : null;

	return (
		<div ref={boxRef} className={styles.noteWrap}>
			<button
				type="button"
				className={`${styles.note} ${option ? styles.noteFilled : ""}`}
				onClick={() => !revealed && setOpen((v) => !v)}
				disabled={revealed && !option}
				aria-expanded={open}
				aria-label={
					option
						? `Tu nota sobre ${player.name}: ${option.label}. Cambiar nota`
						: `Apuntar una sospecha sobre ${player.name}`
				}
			>
				{option ? option.label : "+ nota"}
				{verdict && (
					<span className={`${styles.noteVerdict} ${verdict === "Acertaste" ? styles.noteOk : styles.noteKo}`}>
						{verdict}
					</span>
				)}
			</button>

			{open && (
				<div className={styles.notePad} role="menu" aria-label={`Sospechas sobre ${player.name}`}>
					<p className={styles.notePadHint}>Solo lo ves tú</p>
					{OPTIONS.map((o) => (
						<button
							key={o.key}
							type="button"
							role="menuitemradio"
							aria-checked={note === o.key}
							className={`${styles.notePadItem} ${note === o.key ? styles.notePadItemOn : ""}`}
							onClick={() => {
								setNote(player.id, o.key);
								setOpen(false);
							}}
						>
							{o.label}
						</button>
					))}
					{note && (
						<button
							type="button"
							role="menuitem"
							className={styles.notePadClear}
							onClick={() => {
								setNote(player.id, null);
								setOpen(false);
							}}
						>
							Despegar pósit
						</button>
					)}
				</div>
			)}
		</div>
	);
}

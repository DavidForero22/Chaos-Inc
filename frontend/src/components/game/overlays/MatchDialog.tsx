// src/components/game/overlays/MatchDialog.tsx
// Base de las ventanas que se abren durante la partida: foco, Escape, clic fuera
// y el aviso de que te toca responder, que nunca debe quedar tapado.

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogFocus } from "../../../hooks/ui/useDialogFocus.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useTimerStore } from "../../../store/game/useTimerStore.ts";
import styles from "./MatchDialog.module.css";
import { t } from "../../../i18n/index.ts";

interface MatchDialogProps {
	children: ReactNode;
	/** Sin esto no se puede cerrar: hay que decidir */
	onClose?: () => void;
	labelledBy: string;
	describedBy?: string;
	className?: string;
	/** Cuánto se oscurece la mesa */
	dim?: "dark" | "light" | "none";
	/** En false se puede seguir jugando con la ventana abierta */
	modal?: boolean;
	/** Animación de salida: quien la usa quita la ventana pasados DIALOG_LEAVE_MS */
	closing?: boolean;
}

/** Lo mismo que dura «sale» en el CSS */
export const DIALOG_LEAVE_MS = 200;

export function MatchDialog({
	children,
	onClose,
	labelledBy,
	describedBy,
	className = "",
	dim = "dark",
	modal = true,
	closing = false,
}: MatchDialogProps) {
	const sheetRef = useRef<HTMLDivElement>(null);
	useDialogFocus(sheetRef, modal);

	useEffect(() => {
		if (!onClose) return;
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [onClose]);

	return createPortal(
		// Con el teclado se cierra con Escape
		// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
		<div
			className={`${styles.overlay} ${styles[dim]} ${modal ? "" : styles.free} ${closing ? styles.closing : ""}`}
			data-archivo
			onClick={(e) => {
				// Los clics de un portal suben por React hasta la carta que lo abrió
				e.stopPropagation();
				if (modal && e.target === e.currentTarget) onClose?.();
			}}
		>
			<div
				ref={sheetRef}
				className={`${styles.sheet} ${className}`}
				role="dialog"
				aria-modal={modal || undefined}
				aria-labelledby={labelledBy}
				aria-describedby={describedBy}
				tabIndex={-1}
			>
				{children}
				{onClose && <PendingStrip onRespond={onClose} />}
			</div>
		</div>,
		document.body,
	);
}

/** Aviso con la cuenta atrás cuando la partida espera tu respuesta */
function PendingStrip({ onRespond }: { onRespond: () => void }) {
	const me = useGameStore((state) => state.gameData?.me);
	const { singleAttackSecondsLeft, multiAttackSecondsLeft, sabotageSecondsLeft } =
		useTimerStore();

	if (!me) return null;

	const pending = me.combat_state.is_defending_single
		? { text: t("game:matchDialog.teEstanAtacando"), seconds: singleAttackSecondsLeft }
		: me.combat_state.is_defending_multi
			? { text: t("game:matchDialog.ataqueMasivo"), seconds: multiAttackSecondsLeft }
			: me.conditions.must_discard
				? { text: t("game:matchDialog.descartaUnaCarta"), seconds: sabotageSecondsLeft }
				: null;

	if (!pending) return null;

	return (
		<div className={styles.strip}>
			<p role="alert">{pending.text}</p>
			{pending.seconds !== null && (
				<span className={styles.seconds} role="timer">{t("game:matchDialog.s", { seconds: pending.seconds })}</span>
			)}
			<button type="button" onClick={onRespond}>{t("game:matchDialog.responder")}</button>
		</div>
	);
}

export function CloseButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			className={styles.close}
			onClick={onClick}
			aria-label={t("common:matchDialog.cerrar")}
			title={t("common:matchDialog.cerrar")}
		>
			<span aria-hidden="true">×</span>
		</button>
	);
}

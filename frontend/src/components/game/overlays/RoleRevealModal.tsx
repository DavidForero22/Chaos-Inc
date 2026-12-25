// src/components/game/overlays/RoleRevealModal.tsx
// Tu rol al empezar: una carpeta confidencial que se abre y enseña el informe.
// El Jefe entra directo al informe: su rol es público y su turno ya corre.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { ROLE_CONFIG } from "../../../data/game/roles.ts";
import { useDialogFocus } from "../../../hooks/ui/useDialogFocus.ts";
import { playSound } from "../../../utils/sounds.ts";
import type { GameData, MyData } from "../../../types/live-game.ts";
import { formatClock } from "../lab/GameLabContext.ts";
import styles from "./RoleRevealModal.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

interface RoleRevealModalProps {
	me: MyData;
	game: GameData["game"];
	isMyTurn: boolean;
	turnTimeLeft: number | null;
	onClose: () => void;
}

export function RoleRevealModal({
	me,
	game,
	isMyTurn,
	turnTimeLeft,
	onClose,
}: RoleRevealModalProps) {
	const { role } = me;
	const [isOpen, setIsOpen] = useState(role === "boss");
	const dialogRef = useRef<HTMLDivElement>(null);

	useDialogFocus(dialogRef);

	const isHidden = role === "hidden";
	useEffect(() => {
		if (!isHidden) void playSound("folder");
	}, [isHidden]);

	// Al abrir la carpeta desaparece su botón: el foco pasa al informe
	useEffect(() => {
		if (isOpen) dialogRef.current?.focus({ preventScroll: true });
	}, [isOpen]);

	// Escape cierra el informe, pero no la carpeta: te quedarías sin ver tu rol
	useEffect(() => {
		if (!isOpen) return;
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isOpen, onClose]);

	// La ilustración se descarga con la carpeta aún cerrada
	useEffect(() => {
		if (role !== "hidden") new Image().src = `/gallery/role_reveal_${role}-800.webp`;
	}, [role]);

	if (role === "hidden") return null;
	const config = ROLE_CONFIG[role];

	const boss = game.opponents.find((o) => o.role === "boss");
	const current = game.opponents.find(
		(o) => String(o.id) === String(game.current_turn),
	);
	const secrecy =
		role === "boss"
			? t("game:roleRevealModal.todosSabenQueEresElJefe")
			: [
					role === "union" ? t("game:roleRevealModal.nadieSabeTuRolNiTusCompaneros") : t("game:roleRevealModal.nadieSabeTuRol"),
					boss && t("game:roleRevealModal.elJefeEs", { name: boss.name }),
				].filter(Boolean).join(" ");

	// La partida no espera: aquí se ve qué está pasando en la mesa
	const mustReact =
		me.combat_state.is_defending_single ||
		me.combat_state.is_defending_multi ||
		me.conditions.must_discard;
	const table = mustReact
		? t("game:roleRevealModal.teTocaResponderVuelveALa")
		: isMyTurn
			? turnTimeLeft !== null
				? t("game:roleRevealModal.esTuTurnoQuedan", { time: formatClock(turnTimeLeft) })
				: t("game:roleRevealModal.esTuTurno")
			: current
				? t("game:roleRevealModal.turnoDe", { name: current.name })
				: "";
	const tableNote = table && (
		<p className={`${styles.table} ${mustReact || isMyTurn ? styles.hurry : ""}`}>
			{table}
		</p>
	);

	return (
		<div className={styles.overlay} data-archivo>
			<div
				ref={dialogRef}
				className={`${styles.folder} ${isOpen ? `${styles.open} ${styles[role]}` : styles.closed}`}
				role="dialog"
				aria-modal="true"
				aria-labelledby="role-title"
				aria-describedby="role-goal"
				tabIndex={-1}
			>
				{isOpen ? (
					<>
						<div className={styles.content}>
							<div className={styles.photo}>
								<img
									src={`/gallery/role_reveal_${role}-800.webp`}
									alt=""
									onError={(e) => {
										if (!e.currentTarget.src.endsWith(config.image)) {
											e.currentTarget.src = config.image;
										}
									}}
								/>
							</div>
							<div className={styles.report}>
								<h2 id="role-title">
									<span className={styles.kicker}><RichText text="game:roleRevealModal.informeSecretoTuRol" parts={[<span aria-hidden="true" />, <span className="sr-only" />]} /></span>
									<span className={styles.role}>{config.label}</span>
								</h2>
								<p id="role-goal" className={styles.goal}>
									<span className="ar-marca">{config.goal}</span>
								</p>
								<p className={styles.story}>{config.objective}</p>
								<p className={styles.secrecy}>{secrecy}</p>
							</div>
						</div>
						<div className={styles.actions}>
							{tableNote}
							<button type="button" className="ar-btn" onClick={onClose}>{t("game:roleRevealModal.entendidoATrabajar")}</button>
						</div>
					</>
				) : (
					<>
						<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">{t("game:roleRevealModal.confidencial")}</span>
						<h2 id="role-title" className={styles.closedTitle}>{t("game:roleRevealModal.tuRolEstaDentro")}</h2>
						<p id="role-goal" className={styles.closedText}>{boss ? t("game:roleRevealModal.queNadieMireTuPantallaJefe", { name: boss.name }) : t("game:roleRevealModal.queNadieMireTuPantallaSolo")}</p>
						<button type="button" className="ar-btn" onClick={() => setIsOpen(true)}>{t("game:roleRevealModal.abrirElInforme")}</button>
						{tableNote}
					</>
				)}
			</div>
		</div>
	);
}

// src/components/game/board/GameLog.tsx
// Registro de la partida: lo que ha pasado, separado por turnos.
// Accesibilidad comprobada: SI

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCompactScreen } from "../../../hooks/ui/useCompactScreen";
import { useGameStore } from "../../../store/game/useGameStore";
import { useGameUIStore } from "../../../store/game/useGameUIStore";
import { useNotificationStore } from "../../../store/ui/useNotificationStore";
import type { LogEntry } from "../../../store/ui/useNotificationStore";
import { CloseButton, MatchDialog } from "../overlays/MatchDialog";
import styles from "./GameLog.module.css";

/** ¿El mensaje habla de mí? Unos dicen «te ha atacado» y otros llevan mi nombre */
function isAboutMe(message: string, myName: string) {
	if (/(^|[\s¡])(te|ti|has|usaste)(?=[\s!.,]|$)/i.test(message)) return true;
	const name = myName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return !!name && new RegExp(`(^|[^\\p{L}\\p{N}_])${name}($|[^\\p{L}\\p{N}_])`, "u").test(message);
}

export function GameLog() {
	const logs = useNotificationStore((state) => state.logs);
	const isOpen = useGameUIStore((state) => state.activeModal === "log");
	const setActiveModal = useGameUIStore((state) => state.setActiveModal);

	const [hasNew, setHasNew] = useState(false);
	const prevLengthRef = useRef(logs.length);

	useEffect(() => {
		if (isOpen) {
			prevLengthRef.current = logs.length;
			setHasNew(false);
		} else if (logs.length > prevLengthRef.current) {
			setHasNew(true);
		}
	}, [logs.length, isOpen]);

	const handleClose = useCallback(() => setActiveModal("none"), [setActiveModal]);

	return (
		<>
			<button
				type="button"
				onClick={() => setActiveModal(isOpen ? "none" : "log")}
				className={styles.logButton}
				title="Qué ha pasado"
				aria-label={
					hasNew
						? "Mostrar eventos de partida (Hay mensajes nuevos)"
						: "Mostrar eventos de partida"
				}
				aria-haspopup="dialog"
				aria-expanded={isOpen}
			>
				<svg
					className="w-5 h-5"
					fill="none"
					stroke="currentColor"
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth={2}
						d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
					/>
				</svg>
				{hasNew && !isOpen && (
					<span className="absolute top-7 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-pulse border border-[#1a1a1a]"></span>
				)}
			</button>

			{isOpen && <LogSheet logs={logs} onClose={handleClose} />}
		</>
	);
}

function LogSheet({ logs, onClose }: { logs: LogEntry[]; onClose: () => void }) {
	const compact = useCompactScreen();
	const myName = useGameStore((state) => state.gameData?.me.name ?? "");
	const [onlyMine, setOnlyMine] = useState(false);
	const listRef = useRef<HTMLDivElement>(null);
	const followRef = useRef(true);

	const entries = useMemo(
		() =>
			logs
				.map((entry) => ({ ...entry, mine: isAboutMe(entry.message, myName) }))
				.filter((entry) => !onlyMine || entry.mine),
		[logs, myName, onlyMine],
	);

	// Lo último queda a la vista, salvo que estés leyendo más arriba
	useEffect(() => {
		const list = listRef.current;
		if (list && followRef.current) list.scrollTop = list.scrollHeight;
	}, [entries]);

	return (
		<MatchDialog
			onClose={onClose}
			labelledBy="game-log-title"
			dim={compact ? "light" : "none"}
			modal={compact}
			className={styles.sheet}
		>
			<div className={styles.head}>
				<h2 id="game-log-title">Qué ha pasado</h2>
				<button
					type="button"
					className={styles.filter}
					aria-pressed={onlyMine}
					onClick={() => setOnlyMine((v) => !v)}
				>
					Solo lo mío
				</button>
				<CloseButton onClick={onClose} />
			</div>
			<div
				ref={listRef}
				className={styles.list}
				role="log"
				tabIndex={0}
				aria-labelledby="game-log-title"
				onScroll={(e) => {
					const el = e.currentTarget;
					followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
				}}
			>
				{entries.length === 0 && (
					<p className={styles.empty}>
						{onlyMine ? "Todavía no te ha pasado nada." : "Todavía no ha pasado nada."}
					</p>
				)}
				{entries.map((entry, i) => (
					<div key={entry.id}>
						{entry.turn && entry.turn !== entries[i - 1]?.turn && (
							<h3 className={styles.turn}>{entry.turn}</h3>
						)}
						<p className={styles.entry}>
							<time>{entry.timestamp}</time>
							<span className={entry.mine ? styles.mine : ""}>
								<span className={entry.mine ? "ar-marca" : ""}>{entry.message}</span>
							</span>
						</p>
					</div>
				))}
			</div>
		</MatchDialog>
	);
}

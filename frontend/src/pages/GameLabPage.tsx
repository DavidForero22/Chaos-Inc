// src/pages/GameLabPage.tsx
// Banco de pruebas de la partida (/pruebas/partida). Una partida simulada contra bots,
// sin servidor, con los mismos componentes que la partida real y las mejoras propuestas
// encendidas: arreglos rápidos, pósits de sospecha (7) y el efecto donde ocurre (3).

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaDoorOpen } from "react-icons/fa";
import { useAuthStore } from "../store/auth/useAuthStore.ts";
import { useGameBoard } from "../hooks/game/core/useGameBoard.ts";
import { useGameTimers } from "../hooks/game/core/useGameTimers.ts";
import { useTurnAlert } from "../hooks/game/ui/useTurnAlert.ts";
import { useGameSounds } from "../hooks/game/ui/useGameSounds.ts";
import { useInfoModeGuard } from "../hooks/game/ui/useInfoModeGuard.ts";

import { OpponentsBoard } from "../components/game/board/OpponentsBoard.tsx";
import { PlayerArea } from "../components/game/player/PlayerArea.tsx";
import { Stage } from "../components/game/animations/Stage.tsx";
import { GameLog } from "../components/game/board/GameLog.tsx";
import { Office, OfficeInfo, OfficeTools } from "../components/game/board/Office.tsx";
import { TurnSign } from "../components/game/board/TurnSign.tsx";
import { IconGuide } from "../components/game/board/IconGuide.tsx";
import { SettingsButton } from "../components/ui/SettingsButton.tsx";
import { NotificationStack } from "../components/game/ui/NotificationStack.tsx";
import { OrientationWarning } from "../components/game/ui/OrientationWarning.tsx";

import { GameLabContext } from "../components/game/lab/GameLabContext.ts";
import { SuspicionNote } from "../components/game/lab/SuspicionNote.tsx";
import { LabEffects } from "../components/game/lab/LabEffects.tsx";
import { StagePanel } from "../components/game/lab/StagePanel.tsx";
import { FinalBlow } from "../components/game/animations/FinalBlow.tsx";
import { useStageStore } from "../store/game/useStageStore.ts";
import { startSimulation, stopSimulation, useLabStore } from "../components/game/lab/simulation.ts";
import styles from "../components/game/lab/GameLab.module.css";

const LAB_ID = "lab-yo";

/** Pantalla de carga con estilo de archivo: un ascensor que sube hasta la planta de la mesa */
function LabConnecting({ fixes }: { fixes: boolean }) {
	const [floor, setFloor] = useState(0);
	useEffect(() => {
		const t = setInterval(() => setFloor((f) => Math.min(f + 1, 3)), 300);
		return () => clearInterval(t);
	}, []);

	if (!fixes) {
		return (
			<main className="flex flex-col items-center justify-center h-screen bg-[#393e42] text-white" role="status" aria-live="polite" aria-busy="true">
				<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#cbbe34] mb-4" aria-hidden="true"></div>
				<h2 className="text-xl font-mono animate-pulse">Conectando a la mesa...</h2>
			</main>
		);
	}

	return (
		<main className={styles.connecting} role="status" aria-live="polite" aria-busy="true">
			<div className={styles.lift}>
				<div className={styles.liftDial} aria-hidden="true">
					{["B", "1", "2", "3"].map((f, i) => (
						<span key={f} className={i === floor ? styles.liftOn : ""}>
							{f}
						</span>
					))}
				</div>
				<div className={styles.liftDoors} aria-hidden="true">
					<i />
					<i />
				</div>
				<p className={styles.liftText}>Subiendo a la sala de reuniones…</p>
			</div>
		</main>
	);
}

export default function GameLabPage() {
	const { fixes, notesOn, stageOn, effectsOn, fast, ended, blow, set } = useLabStore();
	const isStageBusy = useStageStore((s) => s.isBusy);
	const [booting, setBooting] = useState(true);
	const [panelOpen, setPanelOpen] = useState(false);
	const [runKey, setRunKey] = useState(0);

	// Sin sesión iniciada, se juega como «Tú» (solo en memoria, no toca tu sesión guardada)
	useEffect(() => {
		const prev = useAuthStore.getState();
		const loggedIn = !!prev.id;
		if (!loggedIn) useAuthStore.setState({ id: LAB_ID, user: "Tú" });
		return () => {
			if (!loggedIn) useAuthStore.setState({ id: null, user: null });
		};
	}, []);

	// Arrancar (y reiniciar) la partida simulada
	useEffect(() => {
		setBooting(true);
		const { id, user } = useAuthStore.getState();
		const t = setTimeout(() => {
			startSimulation(String(id ?? LAB_ID), user ?? "Tú");
			setBooting(false);
		}, 1400);
		return () => {
			clearTimeout(t);
			stopSimulation();
		};
	}, [runKey]);

	const timers = useGameTimers();
	const board = useGameBoard();
	useInfoModeGuard();
	useTurnAlert();
	useGameSounds(timers.turnTimeLeft);

	const lab = useMemo(
		() => ({
			fixes,
			renderOpponentExtra: notesOn ? (p: Parameters<typeof SuspicionNote>[0]["player"]) => <SuspicionNote player={p} /> : undefined,
		}),
		[fixes, notesOn],
	);

	if (booting || !board.gameData || !board.me || !board.game) {
		return <LabConnecting fixes={fixes} />;
	}

	const toggles: { key: "fixes" | "notesOn" | "stageOn" | "effectsOn" | "fast"; label: string; hint: string; value: boolean }[] = [
		{ key: "fixes", label: "Arreglos rápidos", hint: "Reloj 1:54, rol legible y carga propia", value: fixes },
		{ key: "notesOn", label: "7 · Pósits de sospecha", hint: "Pulsa «+ nota» en la ficha de un rival", value: notesOn },
		{ key: "stageOn", label: "Animaciones", hint: "Los personajes actúan en cada jugada", value: stageOn },
		{ key: "effectsOn", label: "3 · Efecto donde ocurre", hint: "Carta en vuelo y sello sobre el objetivo", value: effectsOn },
		{ key: "fast", label: "Bots rápidos", hint: "Los rivales juegan más deprisa", value: fast },
	];

	return (
		<GameLabContext.Provider value={lab}>
			<Office label="Banco de pruebas: partida simulada">
				<OpponentsBoard />
				<TurnSign {...timers} />
				<PlayerArea />
				<Stage />

				<OfficeInfo room="Sala de pruebas" round={board.game.round_number} deck={board.game.deck_count} />
				<OfficeTools>
					<Link to="/" title="Salir del banco de pruebas" aria-label="Salir del banco de pruebas">
						<FaDoorOpen className="w-5 h-5" aria-hidden="true" />
					</Link>
					<GameLog />
					<IconGuide />
					<SettingsButton />
				</OfficeTools>

				<NotificationStack />
				<OrientationWarning />

				{effectsOn && <LabEffects />}

				{/* Panel del banco de pruebas */}
				<aside className={`${styles.panel} ${panelOpen ? styles.panelOpen : ""}`} aria-label="Banco de pruebas">
					<button type="button" className={styles.panelTab} onClick={() => setPanelOpen((v) => !v)} aria-expanded={panelOpen}>
						Pruebas
					</button>
					<div className={styles.panelBody}>
						<h2 className={styles.panelTitle}>Banco de pruebas</h2>
						<p className={styles.panelNote}>Partida simulada con bots. No se guarda nada ni se habla con el servidor.</p>
						<StagePanel />
						{toggles.map((t) => (
							<label key={t.key} className={styles.toggle}>
								<input type="checkbox" checked={t.value} onChange={(e) => set({ [t.key]: e.target.checked })} />
								<span>
									<b>{t.label}</b>
									<small>{t.hint}</small>
								</span>
							</label>
						))}
						<button type="button" className="ar-btn" onClick={() => setRunKey((k) => k + 1)}>
							Repartir de nuevo
						</button>
					</div>
				</aside>

				{blow && <FinalBlow blow={blow} players={[board.me, ...board.game.opponents]} onDone={() => set({ blow: null })} />}

				{ended && !isStageBusy && (
					<div className={styles.endBackdrop} role="dialog" aria-modal="true" aria-labelledby="lab-end-title">
						<div className={styles.endCard}>
							<span className={styles.endStamp} aria-hidden="true">Cerrado</span>
							<h2 id="lab-end-title" className={styles.endTitle}>{ended.title}</h2>
							<p>{ended.text}</p>
							<button type="button" className="ar-btn" onClick={() => setRunKey((k) => k + 1)}>
								Jugar otra
							</button>
						</div>
					</div>
				)}
			</Office>
		</GameLabContext.Provider>
	);
}

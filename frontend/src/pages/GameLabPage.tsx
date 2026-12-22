// src/pages/GameLabPage.tsx
// Banco de pruebas de la partida (/pruebas/partida). Una partida simulada contra bots,
// sin servidor, con los mismos componentes que la partida real y las mejoras propuestas
// encendidas: arreglos rápidos, pósits de sospecha (7) y el efecto donde ocurre (3).

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/auth/useAuthStore.ts";
import { useGameBoard } from "../hooks/game/core/useGameBoard.ts";
import { useGameTimers } from "../hooks/game/core/useGameTimers.ts";
import { useGameUIStore } from "../store/game/useGameUIStore.ts";
import { useInfoModeGuard } from "../hooks/game/ui/useInfoModeGuard.ts";

import { OpponentsBoard } from "../components/game/board/OpponentsBoard.tsx";
import { PlayerArea } from "../components/game/player/PlayerArea.tsx";
import { GameLog } from "../components/game/board/GameLog.tsx";
import { GameBanners } from "../components/game/ui/GameBanners.tsx";
import { IconGuide } from "../components/game/board/IconGuide.tsx";
import { NotificationStack } from "../components/game/ui/NotificationStack.tsx";
import { OrientationWarning } from "../components/game/ui/OrientationWarning.tsx";

import { GameLabContext } from "../components/game/lab/GameLabContext.ts";
import { SuspicionNote } from "../components/game/lab/SuspicionNote.tsx";
import { LabEffects } from "../components/game/lab/LabEffects.tsx";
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
	const { fixes, notesOn, effectsOn, fast, ended, set } = useLabStore();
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

	// Con los arreglos, las texturas de la mesa son las del archivo y no imágenes externas
	useEffect(() => {
		const root = document.documentElement.style;
		if (fixes) {
			root.setProperty("--lab-tex-carton", "var(--ar-fibra)");
			root.setProperty("--lab-tex-papel", "var(--ar-grano)");
		}
		return () => {
			root.removeProperty("--lab-tex-carton");
			root.removeProperty("--lab-tex-papel");
		};
	}, [fixes]);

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
	const selectedCardId = useGameUIStore((s) => s.selectedCardId);
	const setSelectedCardId = useGameUIStore((s) => s.setSelectedCardId);
	const clearSacrifice = useGameUIStore((s) => s.clearSacrifice);
	useInfoModeGuard();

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

	const selectedCard = board.me.cards.find((c) => c.id === selectedCardId);
	const isTargetingMode = selectedCard?.target === "opponent";

	const toggles: { key: "fixes" | "notesOn" | "effectsOn" | "fast"; label: string; hint: string; value: boolean }[] = [
		{ key: "fixes", label: "Arreglos rápidos", hint: "Reloj 1:54, «Correo interno», rol legible, carga y cartón propios", value: fixes },
		{ key: "notesOn", label: "7 · Pósits de sospecha", hint: "Pulsa «+ nota» en la ficha de un rival", value: notesOn },
		{ key: "effectsOn", label: "3 · Efecto donde ocurre", hint: "Carta en vuelo y sello sobre el objetivo", value: effectsOn },
		{ key: "fast", label: "Bots rápidos", hint: "Los rivales juegan más deprisa", value: fast },
	];

	return (
		<GameLabContext.Provider value={lab}>
			<main
				className="relative w-full h-screen overflow-hidden font-mono bg-black"
				style={{ backgroundImage: "url('/background_1.webp')", backgroundSize: "cover", backgroundPosition: "center" }}
				aria-label="Banco de pruebas: partida simulada"
			>
				<GameBanners playerPendingSabotage={board.game.player_pending_sabotage} {...timers} />
				<NotificationStack />

				<OpponentsBoard turnTimeLeft={timers.turnTimeLeft} isTurnPaused={timers.isTurnPaused} />

				{/* Mazo y ronda */}
				<section className="absolute top-0 right-4 z-40 flex gap-2" aria-label="Información general de la partida">
					<div className="bg-[#e5e7eb] border-x-2 border-b-2 border-[#9ca3af] px-3 py-1 pb-2 rounded-b-md shadow-md flex flex-col items-center justify-center" title={`Mazo: ${board.game.deck_count} cartas restantes`}>
						<span className="text-[9px] font-bold text-gray-700 uppercase tracking-wider mb-0.5" aria-hidden="true">Mazo</span>
						<span className="text-sm font-black text-[#393e42] leading-none" aria-hidden="true">{board.game.deck_count}</span>
						<span className="sr-only">Mazo: {board.game.deck_count} cartas restantes</span>
					</div>
					<div className="bg-[#c19a6b] border-x-2 border-b-2 border-[#a68256] px-4 py-1 pb-2 rounded-b-md shadow-md flex flex-col items-center justify-center relative">
						{/* Con los arreglos, la textura es la fibra del archivo y no una imagen externa */}
						<div
							className="absolute inset-0 opacity-20 pointer-events-none rounded-b-md"
							aria-hidden="true"
							style={{
								backgroundImage: fixes ? "var(--ar-fibra)" : "url('https://www.transparenttextures.com/patterns/cardboard.png')",
							}}
						></div>
						<span className="text-[9px] font-bold text-[#5c4a3d] uppercase tracking-wider mb-0.5 relative z-10" aria-hidden="true">Sala de pruebas</span>
						<span className="text-sm font-black text-[#2c1a12] leading-none relative z-10" aria-hidden="true">Ronda {board.game.round_number}</span>
						<span className="sr-only">Sala de pruebas, ronda {board.game.round_number}</span>
					</div>
				</section>

				<nav className="absolute -top-1 left-10 z-48 flex gap-3 items-start" aria-label="Herramientas de partida">
					<Link to="/" className={styles.exitTab} title="Salir del banco de pruebas">
						Salir
					</Link>
					<GameLog />
					<IconGuide />
				</nav>

				{isTargetingMode && (
					<div className="fixed top-1/2 right-0 -translate-y-1/2 z-100 lg:hidden">
						<button
							onClick={() => {
								setSelectedCardId(null);
								clearSacrifice();
							}}
							className="bg-red-600 hover:bg-red-500 text-white font-black px-3 py-6 rounded-l-xl border-y-4 border-l-4 border-red-800 flex items-center justify-center"
							style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
							aria-label="Cancelar selección de carta"
						>
							<span className="transform rotate-180 tracking-widest text-base" aria-hidden="true">CANCELAR</span>
						</button>
					</div>
				)}

				<PlayerArea turnTimeLeft={timers.turnTimeLeft} isTurnPaused={timers.isTurnPaused} />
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

				{ended && (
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
			</main>
		</GameLabContext.Provider>
	);
}

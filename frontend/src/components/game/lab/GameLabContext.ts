// src/components/game/lab/GameLabContext.ts
// Banco de pruebas de la partida. Fuera de /pruebas/partida todo está apagado,
// así que la partida real no cambia hasta que se decida aplicar cada mejora.

import { createContext, useContext, type ReactNode } from "react";
import type { Opponent } from "../../../types/live-game";

export interface GameLabFlags {
	/** Arreglos rápidos: temporizador m:ss, «Correo interno», color de rol legible */
	fixes: boolean;
	/** Algo extra que pintar sobre la ficha de un rival (los pósits de sospecha) */
	renderOpponentExtra?: (player: Opponent) => ReactNode;
}

export const GameLabContext = createContext<GameLabFlags>({ fixes: false });

export const useGameLab = () => useContext(GameLabContext);

/** Colores de rol del archivo, legibles sobre papel */
export const ROLE_INK: Record<string, string> = {
	boss: "var(--ar-jefe)",
	secretary: "var(--ar-secre)",
	union: "var(--ar-sind)",
	intern: "var(--ar-beca)",
};

/** 114 → «1:54» */
export const formatClock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;

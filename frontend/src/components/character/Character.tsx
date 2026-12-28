// src/components/character/Character.tsx
// Dibuja un personaje a partir de sus piezas. Es decorativo: el nombre va siempre al lado.

import { memo, useMemo } from "react";
import { drawCharacter, faceView, INK } from "./draw";
import { VIEWS } from "./views";
import { toLook, type CharacterLook, type Mood } from "./pieces";

export type CharacterView = "face" | keyof typeof VIEWS;

interface CharacterProps {
	/** Tal como llega del servidor; si falta, sale el personaje básico */
	look: CharacterLook | null | undefined;
	/** Cambia la expresión elegida por la que pide el momento */
	mood?: Mood;
	view?: CharacterView;
	/** Cada brazo por separado, para que las animaciones de la mesa puedan sustituirlo */
	splitArms?: boolean;
	className?: string;
}

export const Character = memo(function Character({ look, mood, view = "face", splitArms = false, className }: CharacterProps) {
	// La partida manda datos nuevos a cada rato: solo se vuelve a dibujar si cambian las piezas
	const key = JSON.stringify(look ?? null);
	const { viewBox, markup } = useMemo(() => {
		const pieces = toLook(JSON.parse(key));
		return {
			viewBox: view === "face" ? faceView(pieces) : VIEWS[view],
			markup: { __html: drawCharacter({ ...pieces, mood: mood ?? pieces.mood }, splitArms ? "split" : "whole") },
		};
	}, [key, mood, view, splitArms]);

	return (
		<svg
			viewBox={viewBox}
			className={className}
			data-face={view === "face" || undefined}
			aria-hidden="true"
			focusable="false"
			stroke={INK}
			strokeLinejoin="round"
			strokeLinecap="round"
			// El texto lo genera draw.ts con piezas de una lista cerrada (toLook), nunca con datos libres
			dangerouslySetInnerHTML={markup}
		/>
	);
});

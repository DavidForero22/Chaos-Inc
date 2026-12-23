// src/components/character/Character.tsx
// Dibuja un personaje a partir de sus piezas. Es decorativo: el nombre va siempre al lado.

import { memo, useMemo } from "react";
import { drawCharacter, faceView, INK } from "./draw";
import { toLook, type CharacterLook, type Mood } from "./pieces";

const VIEWS = {
	/** Cuerpo entero */
	full: "4 -22 292 430",
	/** Sentado a la mesa: de los hombros para abajo lo tapa su cartel */
	table: "-16 36 332 352",
	/** Asomado a la ventana de una sala: todos a la misma escala, gorro incluido */
	window: "18 46 264 272",
	/** Miniaturas del editor: con sitio para cualquier gorro, y solo la ropa */
	hat: "32 -20 236 296",
	outfit: "80 262 140 102",
};

export type CharacterView = "face" | keyof typeof VIEWS;

interface CharacterProps {
	/** Tal como llega del servidor; si falta, sale el personaje básico */
	look: CharacterLook | null | undefined;
	/** Cambia la expresión elegida por la que pide el momento */
	mood?: Mood;
	view?: CharacterView;
	className?: string;
}

export const Character = memo(function Character({ look, mood, view = "face", className }: CharacterProps) {
	// La partida manda datos nuevos a cada rato: solo se vuelve a dibujar si cambian las piezas
	const key = JSON.stringify(look ?? null);
	const { viewBox, markup } = useMemo(() => {
		const pieces = toLook(JSON.parse(key));
		return {
			viewBox: view === "face" ? faceView(pieces) : VIEWS[view],
			markup: { __html: drawCharacter({ ...pieces, mood: mood ?? pieces.mood }) },
		};
	}, [key, mood, view]);

	return (
		<svg
			viewBox={viewBox}
			className={className}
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

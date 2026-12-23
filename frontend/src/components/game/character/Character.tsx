// src/components/game/character/Character.tsx
// Dibuja un personaje a partir de su lista de piezas. Es decorativo: el nombre y el
// estado del jugador se leen en su cartel.

import { memo } from "react";
import type { CharacterLook } from "./look";
import { BROWS, EXTRAS, EYES, FACIAL, GLASSES, HAIR, HEADS, INK, MOOD_EYES, MOUTHS, NOSES, OUTFITS } from "./parts";

/** Cómo le va: normal, al borde del despido, despedido o desconectado */
export type Mood = "calm" | "tense" | "fired" | "away";

interface CharacterProps {
	look: CharacterLook;
	mood?: Mood;
	/** Solo la cabeza, para fichas pequeñas */
	headOnly?: boolean;
	className?: string;
}

export const Character = memo(function Character({ look, mood = "calm", headOnly = false, className }: CharacterProps) {
	const head = HEADS[look.head];
	const [left, right] = head.ears;
	const eyes = mood === "fired" || mood === "away" ? MOOD_EYES[mood] : EYES[look.eyes];
	// Las gafas de sol taparían los ojos de despedido
	const glasses = mood === "fired" && look.glasses === "shades" ? null : GLASSES[look.glasses];

	return (
		<svg
			viewBox={headOnly ? "-6 -18 112 136" : "0 -12 200 212"}
			className={className}
			aria-hidden="true"
			focusable="false"
			stroke={INK}
			strokeWidth="6"
			strokeLinejoin="round"
			strokeLinecap="round"
		>
			{!headOnly && OUTFITS[look.outfit](look.outfitColor, look.accentColor)}
			<g transform={headOnly ? undefined : "translate(46 6) scale(1.08)"} strokeWidth="4">
				<g fill={look.skin}>
					<path d={`M${left} 50l-12-4 3 20 12 2zM${right} 50l12-4-3 20-12 2z`} />
					<path d={head.d} strokeWidth="5" />
				</g>
				<g fill={look.hairColor}>{FACIAL[look.facial]}</g>
				{MOUTHS[mood === "tense" ? "teeth" : mood === "fired" ? "crooked" : look.mouth]}
				{eyes}
				<g fill="none">{NOSES[look.nose]}</g>
				<g fill={look.hairColor} transform={`translate(${50 - 50 * head.wide} 0) scale(${head.wide} 1)`}>
					{HAIR[look.hair]}
				</g>
				<g fill="none" strokeWidth="5">{BROWS[mood === "tense" ? "worried" : look.brows]}</g>
				{glasses}
				{EXTRAS[look.extra]}
				{mood === "tense" && (
					<path d="M88 20q9 13 0 18q-9-5 0-18zM12 24q7 10 0 14q-7-4 0-14z" fill="#8fd3ee" strokeWidth="3" />
				)}
			</g>
		</svg>
	);
});

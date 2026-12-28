// src/components/game/animations/SeatedCharacter.tsx
// El personaje sentado a la mesa, preparado para moverse (actor.ts). Es decorativo: el nombre va en su cartel.

import type { CharacterLook, Mood } from "../../character/pieces.ts";
import { Character } from "../../character/Character.tsx";
import { VIEWS } from "../../character/views.ts";
import styles from "./Stage.module.css";

interface SeatedCharacterProps {
	look: CharacterLook | null | undefined;
	mood?: Mood;
	/** Coloca el dibujo; se usa también para la capa de los brazos, que va justo encima */
	className: string;
	isMe?: boolean;
}

export function SeatedCharacter({ look, mood, className, isMe = false }: SeatedCharacterProps) {
	return (
		<span className={styles.seat} aria-hidden="true">
			<span data-body={isMe ? "me" : ""} className={styles.body}>
				<Character look={look} mood={mood} view="table" splitArms className={`${styles.figure} ${className}`} />
				<svg data-limbs viewBox={VIEWS.table} className={className} focusable="false" />
			</span>
		</span>
	);
}

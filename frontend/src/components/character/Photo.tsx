// src/components/character/Photo.tsx
// La foto de un jugador: su cara, el fondo y el marco que ha elegido. El marco sobresale de su caja,
// así que quien la usa le deja sitio. Es decorativa: el nombre va siempre al lado.

import { useMemo } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { Character } from "./Character";
import { INK } from "./paint";
import { BACKDROPS, FRAMES } from "./frames";
import { toLook, type CharacterLook, type Mood } from "./pieces";
import styles from "./Photo.module.css";

interface PhotoProps {
	/** Tal como llega del servidor; si falta, sale el personaje básico */
	look: CharacterLook | null | undefined;
	mood?: Mood;
	/** El marco entero desde unos 60 px, «mini» en las listas y «none» donde ya hay una polaroid */
	frame?: "full" | "mini" | "none";
	className?: string;
}

/** El marco que lleva alguien */
export const frameOf = (look: CharacterLook | null | undefined) => toLook(look).frame;

const Drawing = ({ markup }: { markup: string }) => <g dangerouslySetInnerHTML={{ __html: markup }} />;

export function Photo({ look, mood, frame = "mini", className = "" }: PhotoProps) {
	const pieces = toLook(look);
	const { frame: name, backdrop } = pieces;
	// Algunos marcos llevan texto
	const language = useLanguage();
	const [behind, scenery, front] = useMemo(() => {
		const drawing = FRAMES[name];
		return [
			(frame === "full" && drawing.back?.()) || "",
			BACKDROPS[backdrop]?.() ?? "",
			frame === "none" ? "" : drawing[frame](),
		];
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [name, backdrop, frame, language]);

	return (
		<svg
			viewBox="0 0 200 200"
			className={`${styles.photo} ${frame === "mini" ? styles.mini : ""} ${className}`}
			aria-hidden="true"
			focusable="false"
			stroke={INK}
			strokeLinejoin="round"
			strokeLinecap="round"
		>
			{behind && <Drawing markup={behind} />}
			<rect className={styles.wall} width="200" height="200" />
			{scenery && (
				<svg viewBox="0 0 200 200">
					<Drawing markup={scenery} />
				</svg>
			)}
			<Character look={look} mood={mood} />
			{front && <Drawing markup={front} />}
		</svg>
	);
}

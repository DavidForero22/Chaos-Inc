// src/components/game/overlays/CardInfoModal.tsx
// Ficha de una carta o pasiva: dibujo, efecto, a quién afecta y su nota.
// Accesibilidad comprobada: SI

import { useId } from "react";
import type { CardInstance } from "../../../types/live-game.ts";
import { useCompactScreen } from "../../../hooks/ui/useCompactScreen.ts";
import { CloseButton, MatchDialog } from "./MatchDialog.tsx";
import styles from "./CardInfoModal.module.css";

// Mapa de traducción para los tipos de carta
const TYPE_MAP: Record<string, string> = {
	attack: "Ataque",
	heal: "Curación",
	perk: "Pasiva",
	default: "Utilidad",
};

const TARGET_MAP: Record<string, string> = {
	self: "tú",
	opponent: "un rival",
	opponents: "todos los rivales",
	all: "todos los jugadores",
};

const TYPE_CLASS: Record<string, string> = {
	attack: styles.attack,
	heal: styles.heal,
	perk: styles.perk,
};

interface CardInfoModalProps {
	card: CardInstance;
	onClose: () => void;
}

export function CardInfoModal({ card, onClose }: CardInfoModalProps) {
	const compact = useCompactScreen();
	const id = useId();
	const isChaotic = card.category === "chaotic";
	const color = isChaotic ? styles.chaotic : (TYPE_CLASS[card.type] ?? "");

	return (
		<MatchDialog
			onClose={onClose}
			labelledBy={`${id}-title`}
			describedBy={`${id}-effect`}
			dim={compact ? "light" : "none"}
			className={`${styles.sheet} ${color}`}
		>
			<div className={styles.head}>
				<h2 id={`${id}-title`}>{card.name}</h2>
				<span className={styles.type}>
					<span className="sr-only">Tipo de carta: </span>
					{TYPE_MAP[card.type] || card.type}
				</span>
				<CloseButton onClick={onClose} />
			</div>

			<div className={styles.body}>
				{card.image && (
					<div className={styles.art}>
						<img src={`/cards/${card.image}`} alt="" />
					</div>
				)}
				<div className={styles.text}>
					<p id={`${id}-effect`} className={styles.effect}>
						{card.description}
					</p>
					{TARGET_MAP[card.target] && (
						<p>
							<strong>Afecta a:</strong> {TARGET_MAP[card.target]}
						</p>
					)}
					{isChaotic && (
						<p className={styles.warning}>
							<strong>Carta caótica.</strong> Para jugarla debes sacrificar otra
							carta de tu mano que no sea caótica.
						</p>
					)}
					<p className={styles.lore}>
						{card.lore || "Una carta misteriosa con poderes desconocidos."}
					</p>
				</div>
			</div>
		</MatchDialog>
	);
}

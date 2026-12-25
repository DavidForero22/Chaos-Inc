// src/components/game/overlays/CardInfoModal.tsx
// Ficha de una carta o pasiva: dibujo, efecto, a quién afecta y su nota.
// Accesibilidad comprobada: SI

import { useId } from "react";
import type { CardInstance } from "../../../types/live-game.ts";
import { useCompactScreen } from "../../../hooks/ui/useCompactScreen.ts";
import { CloseButton, MatchDialog } from "./MatchDialog.tsx";
import styles from "./CardInfoModal.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

// Mapa de traducción para los tipos de carta
const TYPE_MAP: Record<string, string> = {
	get attack() { return t("game:cardInfoModal.attack"); },
	get heal() { return t("game:cardInfoModal.heal"); },
	get perk() { return t("game:cardInfoModal.perk"); },
	get default() { return t("game:cardInfoModal.default"); },
};

const TARGET_MAP: Record<string, string> = {
	get self() { return t("game:cardInfoModal.self"); },
	get opponent() { return t("game:cardInfoModal.opponent"); },
	get opponents() { return t("game:cardInfoModal.opponents"); },
	get all() { return t("game:cardInfoModal.all"); },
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
					<span className="sr-only">{t("game:cardInfoModal.tipoDeCarta")}{" "}</span>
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
							<strong>{t("game:cardInfoModal.afectaA")}</strong> {TARGET_MAP[card.target]}
						</p>
					)}
					{isChaotic && (
						<p className={styles.warning}><RichText text="game:cardInfoModal.cartaCaoticaParaJugarlaDebes" parts={[<strong />]} /></p>
					)}
					<p className={styles.lore}>
						{card.lore || t("game:cardInfoModal.unaCartaMisteriosaConPoderes")}
					</p>
				</div>
			</div>
		</MatchDialog>
	);
}

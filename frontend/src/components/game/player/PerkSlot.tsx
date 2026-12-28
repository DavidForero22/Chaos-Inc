// src/components/game/player/PerkSlot.tsx
// Accesibilidad comprobada: SI

import type { PerkSlot as Perk } from "../../../hooks/game/players/useDisplayPerks.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore";
import styles from "./PlayerStats.module.css";
import { t } from "../../../i18n/index.ts";

interface PerkSlotProps {
	perk: Perk;
	/** Un sabotaje solo se paga con cartas de la mano */
	isUnderSabotage?: boolean;
	/** Su carta aún viene volando: el hueco está, pero vacío */
	isLanding?: boolean;
	onInfo: (perk: Perk) => void;
}

export function PerkSlot({ perk, isUnderSabotage = false, isLanding = false, onInfo }: PerkSlotProps) {
	const { isDiscardMode, perksToDiscard, toggleDiscardPerk } = useGameUIStore();
	const isMarked = perksToDiscard.includes(perk.id);
	const canDiscard = isDiscardMode && !isUnderSabotage;
	const name = perk.name ?? perk.title;

	return (
		<button
			type="button"
			data-perk={perk.id}
			data-landing={isLanding || undefined}
			onClick={() => (canDiscard ? toggleDiscardPerk(perk.id) : onInfo(perk))}
			aria-label={
				canDiscard
					? t(isMarked ? "game:perkSlot.desmarcarPasiva" : "game:perkSlot.marcarPasiva", { name })
					: t("game:perkSlot.verInformacionDeLaPasiva", { name })
			}
			aria-pressed={canDiscard ? isMarked : undefined}
			title={canDiscard ? t("game:perkSlot.marcarEstaPasivaParaDescartar") : perk.title}
			className={`${styles.perk} ${canDiscard ? styles.discardable : ""} ${canDiscard && isMarked ? styles.marked : ""}`}
		>
			<img src={perk.image} alt="" draggable={false} />
		</button>
	);
}

import { useLanguage } from "../../../i18n/useLanguage";
import { useMemo } from "react";
import { CARD_NAMES } from "../../../data/game/cards";
import { PERKS_DICTIONARY, VISION_PERK } from "../../../data/game/perks";
import type { PlayerPerks } from "../../../types/live-game";
import { t } from "../../../i18n";

export interface PerkSlot {
	id: string;
	icon: string;
	/** Dibujo de la carta de la que sale */
	image?: string;
	title: string;
	isEmpty?: boolean;
	cardType?: number;
	name?: string;
	lore?: string;
}

export function useDisplayPerks(perks: PlayerPerks) {
	const language = useLanguage();
	return useMemo(() => {
		const slots: PerkSlot[] = [];

		if (!perks) return slots;

		// Procesar perks booleanos
		Object.entries(PERKS_DICTIONARY).forEach(([key, config]) => {
			if (perks[key as keyof typeof perks]) {
				slots.push({ id: key, ...config, name: CARD_NAMES[config.cardType] });
			}
		});

		// Procesar perks con logica especifica
		if ((perks.vision_bonus ?? 0) > 0) {
			const vb = perks.vision_bonus;
			slots.push({
				...VISION_PERK,
				id: "vision_bonus",
				icon: vb === 1 ? "👓" : "🔭",
				title: t("game:useDisplayPerks.alcanceVisual", { vb }),
				name: CARD_NAMES[VISION_PERK.cardType],
			});
		}

		// Rellenar con huecos vacíos
		while (slots.length < 3) {
			slots.push({
				id: `empty-${slots.length}`,
				icon: "-",
				title: t("game:useDisplayPerks.espacioDeEquipamientoLibre"),
				isEmpty: true,
			});
		}

		return slots;
		// eslint-disable-next-line react-hooks/exhaustive-deps -- los textos se leen al calcularlo
	}, [perks, language]);
}

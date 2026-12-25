import { t } from "../../i18n";

interface PerkInfo {
	icon: string;
	image: string;
	title: string;
	/** Carta de la que sale: de ella toma el nombre */
	cardType: number;
	lore: string;
}

export const PERKS_DICTIONARY: Record<string, PerkInfo> = {
	has_shield: {
		icon: "🛡️",
		image: "/cards/shield.png",
		get title() { return t("game:perks.has_shield_title"); },
		cardType: 5,
		get lore() { return t("game:perks.has_shield_lore"); },
	},
	has_distance: {
		icon: "💻",
		image: "/cards/distance.png",
		get title() { return t("game:perks.has_distance_title"); },
		cardType: 11,
		get lore() { return t("game:perks.has_distance_lore"); },
	},
	has_storage: {
		icon: "🎒",
		image: "/cards/storage.png",
		get title() { return t("game:perks.has_storage_title"); },
		cardType: 13,
		get lore() { return t("game:perks.has_storage_lore"); },
	},
	has_luck: {
		icon: "🍀",
		image: "/cards/luck.png",
		get title() { return t("game:perks.has_luck_title"); },
		cardType: 14,
		get lore() { return t("game:perks.has_luck_lore"); },
	},
	has_potato_launcher: {
		icon: "💣",
		image: "/cards/potato_launcher.png",
		get title() { return t("game:perks.has_potato_launcher_title"); },
		cardType: 16,
		get lore() { return t("game:perks.has_potato_launcher_lore"); },
	},
};

/** El Catalejo se apila, así que su título e icono dependen de cuántos lleves */
export const VISION_PERK = {
	image: "/cards/vision.png",
	cardType: 10,
	get lore() { return t("game:perks.lore"); },
};

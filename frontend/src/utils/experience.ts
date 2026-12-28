// Mismas constantes que ExperienceService.php
import { t } from "../i18n";

const LEVEL_BASE = 50;
const LEVEL_EXPONENT = 1.5;
const MAX_LEVEL = 50;
/** Porcentaje de experiencia de una sola persona contra bots. En una sala lo manda el servidor (xp_share) */
export const SOLO_XP_SHARE = 30;

export function xpRequiredForLevel(level: number): number {
	return Math.round(LEVEL_BASE * Math.pow(level, LEVEL_EXPONENT));
}

export function totalXpForLevel(level: number): number {
	let total = 0;
	for (let i = 1; i < level; i++) {
		total += xpRequiredForLevel(i);
	}
	return total;
}

export function levelFromXp(totalXp: number): number {
	let level = 1;
	let accumulated = 0;

	while (level < MAX_LEVEL) {
		const cost = xpRequiredForLevel(level);
		if (accumulated + cost > totalXp) break;
		accumulated += cost;
		level++;
	}

	return level;
}

export function getLevelProgress(totalXp: number): {
	level: number;
	xpCurrent: number;
	xpNeeded: number;
	percent: number;
	isMaxLevel: boolean;
} {
	const level = levelFromXp(totalXp);
	const isMaxLevel = level >= MAX_LEVEL;
	const floor = totalXpForLevel(level);
	const next = isMaxLevel ? floor : totalXpForLevel(level + 1);
	const xpNeeded = next - floor;
	const xpCurrent = totalXp - floor;
	const percent = isMaxLevel
		? 100
		: Math.min(100, Math.round((xpCurrent / xpNeeded) * 100));

	return { level, xpCurrent, xpNeeded, percent, isMaxLevel };
}

/** Un rango cada 5 niveles. Son adjetivos que valen para cualquiera, sin género */
const RANKS = [
	() => t("common:experience.principiante"),
	() => t("common:experience.eventual"),
	() => t("common:experience.eficiente"),
	() => t("common:experience.competente"),
	() => t("common:experience.solvente"),
	() => t("common:experience.influyente"),
	() => t("common:experience.imponente"),
	() => t("common:experience.imprescindible"),
	() => t("common:experience.intocable"),
	() => t("common:experience.prejubilable"),
];

export function getRankLabel(level: number): string {
	return RANKS[Math.min(RANKS.length, Math.ceil(level / 5)) - 1]();
}

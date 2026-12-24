// src/components/profile/information/honor/metals.ts
// Colores y grosor del marco de logros en cada rango.

import type { AchievementRank } from "../../../../utils/achievementProgress.ts";

export interface Metal {
	dark: string;
	mid: string;
	light: string;
	shine: string;
	/** Grosor del marco en píxeles, antes de reducirlo en móvil */
	thickness: number;
}

export const METALS: Record<AchievementRank, Metal> = {
	none: { dark: "#6f5a37", mid: "#b39a6b", light: "#d3bf94", shine: "#e9dbb9", thickness: 16 },
	bronze: { dark: "#54230d", mid: "#a9572a", light: "#df9560", shine: "#ffd8b8", thickness: 20 },
	silver: { dark: "#4c545d", mid: "#98a1aa", light: "#d9dfe4", shine: "#ffffff", thickness: 24 },
	gold: { dark: "#6e4504", mid: "#c08c1e", light: "#f2cf62", shine: "#fff8d6", thickness: 29 },
	platinum: { dark: "#3f5a6d", mid: "#9dbccd", light: "#e3f0f6", shine: "#ffffff", thickness: 34 },
};

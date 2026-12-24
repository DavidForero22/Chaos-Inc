// src/utils/achievementProgress.ts
// Progreso y rango de un perfil según los logros activos que tiene conseguidos.

import { ACHIEVEMENTS } from "../data/app/achievements.ts";
import type { UserAchievement } from "../types/user.ts";

export type AchievementRank = "none" | "bronze" | "silver" | "gold" | "platinum";

export function getAchievementProgress(userAchievements: UserAchievement[] = []) {
	const owned = new Set(userAchievements.map((a) => String(a.id)));
	// Solo los logros activos cuentan para el progreso
	const active = ACHIEVEMENTS.filter((a) => a.active);
	const total = active.length;
	const unlockedCount = active.filter((a) => owned.has(a.id)).length;
	const percentage = total > 0 ? Math.round((unlockedCount / total) * 100) : 0;

	let rank: AchievementRank = "gold";
	if (unlockedCount === 0) rank = "none";
	else if (unlockedCount === total) rank = "platinum";
	else if (percentage <= 25) rank = "bronze";
	else if (percentage <= 50) rank = "silver";

	return { unlockedCount, total, percentage, rank };
}

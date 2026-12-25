// src/config/gameResults.ts

import type { PlayerRole } from "../../types/live-game";
import { t } from "../../i18n";

export type WinnerRole = "boss" | "union" | "intern" | "canceled" | null;
export type ConfigKey = "boss" | "union" | "intern" | "canceled";

export const RESULT_CONFIG: Record<
	ConfigKey,
	{
		name: string;
		unlockHint: string;
		headline: string;
		image: string;
		subtitle: string;
		description: string;
		winners: PlayerRole[];
	}
> = {
	boss: {
		get name() { return t("game:gameResults.boss_name"); },
		get unlockHint() { return t("game:gameResults.boss_unlockHint"); },
		get headline() { return t("game:gameResults.boss_headline"); },
		image: "/game-result/game_result_boss.jpg",
		get subtitle() { return t("game:gameResults.boss_subtitle"); },
		get description() { return t("game:gameResults.boss_description"); },
		winners: ["boss", "secretary"],
	},
	union: {
		get name() { return t("game:gameResults.union_name"); },
		get unlockHint() { return t("game:gameResults.union_unlockHint"); },
		get headline() { return t("game:gameResults.union_headline"); },
		image: "/game-result/game_result_union.jpg",
		get subtitle() { return t("game:gameResults.union_subtitle"); },
		get description() { return t("game:gameResults.union_description"); },
		winners: ["union"],
	},
	intern: {
		get name() { return t("game:gameResults.intern_name"); },
		get unlockHint() { return t("game:gameResults.intern_unlockHint"); },
		get headline() { return t("game:gameResults.intern_headline"); },
		image: "/game-result/game_result_intern.jpg",
		get subtitle() { return t("game:gameResults.intern_subtitle"); },
		get description() { return t("game:gameResults.intern_description"); },
		winners: ["intern"],
	},
	canceled: {
		get name() { return t("game:gameResults.canceled_name"); },
		get unlockHint() { return t("game:gameResults.canceled_unlockHint"); },
		get headline() { return t("game:gameResults.canceled_headline"); },
		image: "/game-result/game_result_cancelled.jpg",
		get subtitle() { return t("game:gameResults.canceled_subtitle"); },
		get description() { return t("game:gameResults.canceled_description"); },
		winners: [],
	},
};

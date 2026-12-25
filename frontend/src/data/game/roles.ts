// src/config/roles.ts

import type { MyData } from "../../types/live-game.ts";
import { t } from "../../i18n/index.ts";

export type DisplayRole = MyData["role"];
export type DisplayableRole = Exclude<DisplayRole, "hidden">;

/**
 * Traduccion de las claves de los roles
 */
export const ROLE_LABELS: Record<DisplayableRole, string> = {
	get boss() { return t("game:roles.boss"); },
	get secretary() { return t("game:roles.secretary"); },
	get intern() { return t("game:roles.intern"); },
	get union() { return t("game:roles.union"); },
};

export const ROLE_CONFIG: Record<
	DisplayableRole,
	{
		label: string;
		color: string;
		image: string;
		/** Cómo se gana, en una frase */
		goal: string;
		/** El mismo objetivo, contado con su historia */
		objective: string;
		unlockHint: string;
	}
> = {
	boss: {
		get label() { return ROLE_LABELS.boss; },
		color: "text-yellow-400",
		image: "/roles/role_reveal_boss.webp",
		get goal() { return t("game:roles.boss_goal"); },
		get objective() { return t("game:roles.boss_objective"); },
		get unlockHint() { return t("game:roles.boss_unlockHint"); },
	},
	secretary: {
		get label() { return ROLE_LABELS.secretary; },
		color: "text-blue-400",
		image: "/roles/role_reveal_secretary.webp",
		get goal() { return t("game:roles.secretary_goal"); },
		get objective() { return t("game:roles.secretary_objective"); },
		get unlockHint() { return t("game:roles.secretary_unlockHint"); },
	},
	intern: {
		get label() { return ROLE_LABELS.intern; },
		color: "text-green-400",
		image: "/roles/role_reveal_intern.webp",
		get goal() { return t("game:roles.intern_goal"); },
		get objective() { return t("game:roles.intern_objective"); },
		get unlockHint() { return t("game:roles.intern_unlockHint"); },
	},
	union: {
		get label() { return ROLE_LABELS.union; },
		color: "text-red-400",
		image: "/roles/role_reveal_union.webp",
		get goal() { return t("game:roles.union_goal"); },
		get objective() { return t("game:roles.union_objective"); },
		get unlockHint() { return t("game:roles.union_unlockHint"); },
	},
};

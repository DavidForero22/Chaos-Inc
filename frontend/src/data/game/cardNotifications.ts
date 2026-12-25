import type { NotificationType } from "../../store/ui/useNotificationStore";

export type TargetScope = "single" | "all" | "opponents" | "self";

export const CARD_NOTIFICATION_DICT: Record<
	number,
	{ type: NotificationType; icon: string; scope: TargetScope }
> = {
	1: { type: "attack", icon: "attack", scope: "single" },
	2: { type: "heal", icon: "heal", scope: "self" },
	3: { type: "default", icon: "dodge", scope: "self" },
	4: { type: "default", icon: "steal", scope: "single" },
	5: { type: "perk", icon: "perk", scope: "self" },
	6: { type: "default", icon: "block", scope: "single" },
	7: {
		type: "attack",
		icon: "all",
		scope: "opponents",
	},
	8: { type: "heal", icon: "all", scope: "all" },
	9: { type: "default", icon: "discard", scope: "single" },
	10: { type: "perk", icon: "perk", scope: "self" },
	11: { type: "perk", icon: "perk", scope: "self" },
	12: { type: "default", icon: "discard", scope: "single" },
	13: { type: "perk", icon: "perk", scope: "self" },
	14: { type: "perk", icon: "perk", scope: "self" },
	15: { type: "default", icon: "steal", scope: "opponents" },
	16: { type: "perk", icon: "perk", scope: "self" },
	17: { type: "heal", icon: "heal", scope: "single" },
};

// src/data/iconGuideData.ts

import type { IconType } from "react-icons";
import { RiSwordFill } from "react-icons/ri";
import { GiHealthNormal } from "react-icons/gi";
import { FaRunning, FaTrash, FaUser, FaUsers } from "react-icons/fa";
import { IoIosLock } from "react-icons/io";
import { IoHandLeftSharp } from "react-icons/io5";
import { BsBackpack2Fill } from "react-icons/bs";
import { ImTarget } from "react-icons/im";
import { HiUsers } from "react-icons/hi";
import { t } from "../../i18n";

export interface GuideItem {
	icon: IconType;
	name: string;
	desc: string;
	/** Lo que hace la carta o a quién va dirigida */
	group: "effect" | "target";
}

export const GUIDE_ITEMS: GuideItem[] = [
	{
		icon: RiSwordFill,
		get name() { return t("game:iconGuideItems.1_name"); },
		get desc() { return t("game:iconGuideItems.1_desc"); },
		group: "effect",
	},
	{
		icon: GiHealthNormal,
		get name() { return t("game:iconGuideItems.2_name"); },
		get desc() { return t("game:iconGuideItems.2_desc"); },
		group: "effect",
	},
	{
		icon: FaRunning,
		get name() { return t("game:iconGuideItems.3_name"); },
		get desc() { return t("game:iconGuideItems.3_desc"); },
		group: "effect",
	},
	{
		icon: IoIosLock,
		get name() { return t("game:iconGuideItems.4_name"); },
		get desc() { return t("game:iconGuideItems.4_desc"); },
		group: "effect",
	},
	{
		icon: IoHandLeftSharp,
		get name() { return t("game:iconGuideItems.5_name"); },
		get desc() { return t("game:iconGuideItems.5_desc"); },
		group: "effect",
	},
	{
		icon: FaTrash,
		get name() { return t("game:iconGuideItems.6_name"); },
		get desc() { return t("game:iconGuideItems.6_desc"); },
		group: "effect",
	},
	{
		icon: BsBackpack2Fill,
		get name() { return t("game:iconGuideItems.7_name"); },
		get desc() { return t("game:iconGuideItems.7_desc"); },
		group: "effect",
	},
	{
		icon: FaUser,
		get name() { return t("game:iconGuideItems.8_name"); },
		get desc() { return t("game:iconGuideItems.8_desc"); },
		group: "target",
	},
	{
		icon: ImTarget,
		get name() { return t("game:iconGuideItems.9_name"); },
		get desc() { return t("game:iconGuideItems.9_desc"); },
		group: "target",
	},
	{
		icon: HiUsers,
		get name() { return t("game:iconGuideItems.10_name"); },
		get desc() { return t("game:iconGuideItems.10_desc"); },
		group: "target",
	},
	{
		icon: FaUsers,
		get name() { return t("game:iconGuideItems.11_name"); },
		get desc() { return t("game:iconGuideItems.11_desc"); },
		group: "target",
	},
];

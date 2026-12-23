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
		name: "Atacar",
		desc: "Aumenta el estrés del objetivo.",
		group: "effect",
	},
	{
		icon: GiHealthNormal,
		name: "Curar",
		desc: "Reduce tu propio estrés.",
		group: "effect",
	},
	{
		icon: FaRunning,
		name: "Esquivar",
		desc: "Evade el próximo ataque entrante.",
		group: "effect",
	},
	{
		icon: IoIosLock,
		name: "Bloquear",
		desc: "Bloquea el siguiente turno del objetivo.",
		group: "effect",
	},
	{
		icon: IoHandLeftSharp,
		name: "Robar",
		desc: "Roba una carta de la mano del objetivo.",
		group: "effect",
	},
	{
		icon: FaTrash,
		name: "Descartar",
		desc: "Obliga a descartar cartas.",
		group: "effect",
	},
	{
		icon: BsBackpack2Fill,
		name: "Pasiva",
		desc: "Habilidad pasiva.",
		group: "effect",
	},
	{
		icon: FaUser,
		name: "Tú",
		desc: "La carta solo te afecta a ti.",
		group: "target",
	},
	{
		icon: ImTarget,
		name: "Rival",
		desc: "Requiere seleccionar a un objetivo.",
		group: "target",
	},
	{
		icon: HiUsers,
		name: "Rivales",
		desc: "Afecta al resto de jugadores.",
		group: "target",
	},
	{
		icon: FaUsers,
		name: "Todos",
		desc: "Afecta a todos en la partida.",
		group: "target",
	},
];

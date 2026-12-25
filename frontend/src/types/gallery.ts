import type { DisplayRole } from "../data/game/roles";
import type { ConfigKey as EndingKey } from "../data/game/gameResults.ts";

// ── Respuesta del backend ──
export interface GalleryCard {
	id: number;
	display_name: string;
	description: string | null;
	lore: string | null;
	image_path: string | null;
	type: "attack" | "heal" | "perk" | "default";
	target?: "self" | "opponent" | "opponents" | "all" | "none";
	is_discovered: boolean;
	times_played: number;
	category: "normal" | "chaotic";
	discovered_at: string | null;
}

export interface GalleryExtra {
	id: number;
	name: string;
	achievements_required: number;
	is_unlocked: boolean;
	// Solo llegan si está desbloqueado
	description?: string;
	image?: string | null;
	images?: string[] | null;
}

export interface GalleryResponse {
	cards: GalleryCard[];
	roles: DisplayRole[]; // ej: ["boss", "secretary", ...]
	endings: EndingKey[]; // ej: ["boss", "canceled", ...]
	extras: GalleryExtra[];
	achievements_count: number;
}

// ── Datos preparados para el álbum ──
export type GalleryTab = "cards" | "roles" | "endings" | "extras";

/** Un hueco del álbum: las cuatro secciones comparten la misma forma */
export interface GalleryItem {
	id: string;
	tab: GalleryTab;
	name: string;
	unlocked: boolean;
	/** Cómo se consigue, para los que faltan */
	hint: string;
	/** Texto del primer sello: tipo de carta, "Rol", "Final" o "Extra" */
	kind: string;
	/** Tipo de carta (attack, heal, perk, default), para filtrar */
	type?: string;
	target?: string;
	chaotic: boolean;
	text: string;
	lore?: string;
	/** Imágenes a tamaño completo (varias si es un documento) */
	images: string[];
	discoveredAt?: string | null;
	timesPlayed?: number;
}

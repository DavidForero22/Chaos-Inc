// src/hooks/profile/useGalleryData.ts

import { useEffect, useState } from "react";
import api from "../../api/axios";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore";
import { ROLE_CONFIG, type DisplayableRole } from "../../data/game/roles";
import {
	RESULT_CONFIG,
	type ConfigKey as EndingKey,
} from "../../data/game/gameResults";
import type {
	GalleryItem,
	GalleryResponse,
	GalleryTab,
} from "../../types/gallery";

type Album = Record<GalleryTab, GalleryItem[]>;

const ROLES: DisplayableRole[] = ["boss", "secretary", "intern", "union"];
const ENDINGS: EndingKey[] = ["boss", "union", "intern", "canceled"];

/** Título de todo lo que falta por conseguir, para no destripar qué es */
const HIDDEN_NAME = "Sin descubrir";

const TYPE_LABELS: Record<string, string> = {
	attack: "Ataque",
	heal: "Curación",
	perk: "Pasiva",
	default: "Utilidad",
};

const TARGET_LABELS: Record<string, string> = {
	self: "Uno mismo",
	opponent: "Un rival",
	opponents: "Varios rivales",
	all: "Todos",
};

function buildAlbum(data: GalleryResponse): Album {
	const logros = data.achievements_count ?? 0;

	return {
		cards: data.cards.map((c) => ({
			id: String(c.id),
			tab: "cards",
			name: c.is_discovered ? c.display_name : HIDDEN_NAME,
			unlocked: c.is_discovered,
			hint: "Juega una partida y ten esta carta en tu mano para descubrirla.",
			kind: TYPE_LABELS[c.type] ?? c.type,
			target: c.target && TARGET_LABELS[c.target],
			chaotic: c.category === "chaotic",
			text: c.description ?? "",
			lore: c.lore ?? undefined,
			images: c.image_path ? [`/cards/${c.image_path}`] : [],
			discoveredAt: c.discovered_at,
			timesPlayed: c.times_played,
		})),
		roles: ROLES.map((role) => {
			const config = ROLE_CONFIG[role];
			const unlocked = data.roles?.includes(role) ?? false;
			return {
				id: role,
				tab: "roles",
				name: unlocked ? config.label : HIDDEN_NAME,
				unlocked,
				hint: config.unlockHint,
				kind: "Rol",
				chaotic: false,
				text: config.objective,
				images: [config.image],
			};
		}),
		endings: ENDINGS.map((ending) => {
			const config = RESULT_CONFIG[ending];
			const unlocked = data.endings?.includes(ending) ?? false;
			return {
				id: ending,
				tab: "endings",
				name: unlocked ? config.name : HIDDEN_NAME,
				unlocked,
				hint: config.unlockHint,
				kind: "Final",
				chaotic: false,
				text: config.description,
				images: [config.image],
			};
		}),
		extras: data.extras.map((e) => ({
			id: String(e.id),
			tab: "extras",
			name: e.is_unlocked ? e.name : HIDDEN_NAME,
			unlocked: e.is_unlocked,
			hint: `Consigue ${e.achievements_required} ${e.achievements_required === 1 ? "logro" : "logros"}. Llevas ${logros}.`,
			kind: "Extra",
			chaotic: false,
			text: e.description ?? "",
			images: e.images?.length ? e.images : e.image ? [e.image] : [],
		})),
	};
}

// Última galería vista: al reabrir se muestra al momento y se actualiza por detrás
let cache: { userId: string | null; album: Album } | null = null;

export function useGalleryData() {
	const userId = useAuthStore((s) => s.id);
	const [album, setAlbum] = useState<Album | null>(() =>
		cache && cache.userId === userId ? cache.album : null,
	);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		api
			.get("/gallery", { hideLoader: true } as any)
			.then((res) => {
				const next = buildAlbum(res.data.data || res.data);
				cache = { userId, album: next };
				announceAchievements(res.data.newAchievements);
				if (active) {
					setAlbum(next);
					setError(null);
				}
			})
			.catch((err: any) => {
				console.error("Gallery error:", err);
				if (active) {
					setError(err.response?.data?.message || "Error al cargar la galería");
				}
			});

		return () => {
			active = false;
		};
	}, [userId]);

	// Si falla la actualización pero hay datos guardados, se sigue mostrando el álbum
	return { album, loading: !album && !error, error: album ? null : error };
}

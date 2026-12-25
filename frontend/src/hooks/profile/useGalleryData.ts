// src/hooks/profile/useGalleryData.ts

import { useLanguage } from "../../i18n/useLanguage";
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
import { t, type Language } from "../../i18n";

type Album = Record<GalleryTab, GalleryItem[]>;

const ROLES: DisplayableRole[] = ["boss", "secretary", "intern", "union"];
const ENDINGS: EndingKey[] = ["boss", "union", "intern", "canceled"];

/** Título de todo lo que falta por conseguir, para no destripar qué es */
const hiddenName = () => t("profile:useGalleryData.sinDescubrir");

const TYPE_LABELS: Record<string, string> = {
	get attack() { return t("profile:useGalleryData.attack"); },
	get heal() { return t("profile:useGalleryData.heal"); },
	get perk() { return t("profile:useGalleryData.perk"); },
	get default() { return t("profile:useGalleryData.default"); },
};

const TARGET_LABELS: Record<string, string> = {
	get self() { return t("profile:useGalleryData.self"); },
	get opponent() { return t("profile:useGalleryData.opponent"); },
	get opponents() { return t("profile:useGalleryData.opponents"); },
	get all() { return t("profile:useGalleryData.all"); },
};

function buildAlbum(data: GalleryResponse): Album {
	const logros = data.achievements_count ?? 0;

	return {
		cards: data.cards.map((c) => ({
			id: String(c.id),
			tab: "cards",
			name: c.is_discovered ? c.display_name : hiddenName(),
			unlocked: c.is_discovered,
			hint: t("profile:useGalleryData.juegaUnaPartidaYTenEsta"),
			type: c.type,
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
				name: unlocked ? config.label : hiddenName(),
				unlocked,
				hint: config.unlockHint,
				kind: t("profile:useGalleryData.rol"),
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
				name: unlocked ? config.name : hiddenName(),
				unlocked,
				hint: config.unlockHint,
				kind: t("profile:useGalleryData.final"),
				chaotic: false,
				text: config.description,
				images: [config.image],
			};
		}),
		extras: data.extras.map((e) => ({
			id: String(e.id),
			tab: "extras",
			name: e.is_unlocked ? e.name : hiddenName(),
			unlocked: e.is_unlocked,
			hint: t("profile:useGalleryData.consigueLogros", { count: e.achievements_required, unlocked: logros }),
			kind: t("profile:useGalleryData.extra"),
			chaotic: false,
			text: e.description ?? "",
			images: e.images?.length ? e.images : e.image ? [e.image] : [],
		})),
	};
}

// Última galería vista: al reabrir se muestra al momento y se actualiza por detrás
let cache: { userId: string | null; language: Language; album: Album } | null = null;

export function useGalleryData() {
	const userId = useAuthStore((s) => s.id);
	const language = useLanguage();
	const [album, setAlbum] = useState<Album | null>(() =>
		cache && cache.userId === userId && cache.language === language ? cache.album : null,
	);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;

		api
			.get("/gallery", { hideLoader: true } as any)
			.then((res) => {
				const next = buildAlbum(res.data.data || res.data);
				cache = { userId, language, album: next };
				announceAchievements(res.data.newAchievements);
				if (active) {
					setAlbum(next);
					setError(null);
				}
			})
			.catch((err: any) => {
				console.error("Gallery error:", err);
				if (active) {
					setError(err.response?.data?.message || t("profile:useGalleryData.errorAlCargarLaGaleria"));
				}
			});

		return () => {
			active = false;
		};
	}, [userId, language]);

	// Si falla la actualización pero hay datos guardados, se sigue mostrando el álbum
	return { album, loading: !album && !error, error: album ? null : error };
}

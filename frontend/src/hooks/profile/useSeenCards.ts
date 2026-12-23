// src/hooks/profile/useSeenCards.ts
// Recuerda en este navegador qué cartas recién descubiertas ya se han mirado,
// para quitarles la etiqueta "Nueva".

import { useState } from "react";
import type { GalleryItem } from "../../types/gallery";

const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

function read(key: string): string[] {
	try {
		const value = JSON.parse(localStorage.getItem(key) ?? "[]");
		return Array.isArray(value) ? value : [];
	} catch {
		return [];
	}
}

export function useSeenCards(userId: string | null) {
	const key = `galeria-vistas-${userId}`;
	const [seen, setSeen] = useState<string[]>(() => read(key));

	const isNew = (item: GalleryItem) =>
		!!item.discoveredAt &&
		Date.now() - new Date(item.discoveredAt).getTime() < RECENT_MS &&
		!seen.includes(item.id);

	const markSeen = (item: GalleryItem) => {
		if (!isNew(item)) return;
		const next = [...seen, item.id];
		setSeen(next);
		try {
			localStorage.setItem(key, JSON.stringify(next));
		} catch {
			// Sin almacenamiento: la etiqueta volverá a salir, no pasa nada
		}
	};

	return { isNew, markSeen };
}

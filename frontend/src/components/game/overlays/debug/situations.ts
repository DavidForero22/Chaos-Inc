// src/components/game/overlays/debug/situations.ts
// Situaciones preparadas: varios cambios de una vez, para no montar lo mismo en cada prueba.

import type { CardCatalogItem } from "../../../../types/api";
import type { BasePlayer, GameData } from "../../../../types/live-game";
import { allPlayers, type DebugChange } from "../../../../hooks/game/utils/useDebug";

export interface Situation {
	name: string;
	detail: string;
	/** Vacío: ahora mismo no se puede montar */
	changes: DebugChange[];
}

const isBoss = (p: BasePlayer) => p.role === "boss" || p.conditions.acting_boss;
const isRival = (p: BasePlayer) => !isBoss(p) && (p.role === "union" || p.role === "intern");

/** Los menos posibles contigo dentro sin que la partida se dé por ganada: un jefe y alguien en su contra */
function lastOnes(players: BasePlayer[]): BasePlayer[] | null {
	const me = players[0];
	const online = players.filter((p) => p.is_online);
	const boss = online.find(isBoss);
	const rival = isRival(me) ? me : online.find(isRival);
	return boss && rival ? players.filter((p) => p === me || p === boss || p === rival) : null;
}

export function getSituations(data: GameData, catalog: CardCatalogItem[]): Situation[] {
	const players = allPlayers(data);
	const me = data.me.id;
	const alive = players.filter((p) => !p.is_dead);
	const last = lastOnes(players);
	const cards = (perks: boolean) => {
		const ids = catalog.filter((c) => (c.type === "perk") === perks).map((c) => c.id);
		return ids.length ? [{ player_id: me, add_cards: ids }] : [];
	};

	return [
		{
			name: "A un golpe",
			detail: "Todos los que siguen en pie, con 1 de energía",
			changes: alive.map((p) => ({ player_id: p.id, set_stress: p.max_stress - 1 })),
		},
		{
			name: "Todos a tope",
			detail: "Vuelven los eliminados y todos con la energía llena",
			changes: players.map((p) => ({ player_id: p.id, set_is_dead: false, set_stress: 0 })),
		},
		{
			name: "Final de partida",
			detail: last
				? `Siguen en pie ${last.map((p) => (p.id === me ? "tú" : p.name)).reverse().join(" y ")}`
				: "Hace falta un jefe conectado y alguien en su contra",
			changes: last ? players.map((p) => ({ player_id: p.id, set_is_dead: !last.includes(p) })) : [],
		},
		{
			name: "Mano llena",
			detail: "Una carta de cada para ti, sin las pasivas",
			changes: cards(false),
		},
		{
			name: "Todas las pasivas",
			detail: "Una de cada en tu mano",
			changes: cards(true),
		},
	];
}

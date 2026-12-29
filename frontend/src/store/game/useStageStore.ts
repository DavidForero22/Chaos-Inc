// src/store/game/useStageStore.ts
// Lo que las animaciones de la mesa piden a las fichas: que sigan enseñando el estrés de antes hasta que
// llega el golpe, que escondan una pasiva hasta que se clava y que salga tu personaje.

import { create } from "zustand";
import type { Mood } from "../../components/character/pieces";

/** Cómo se ve a alguien mientras su animación no llega al momento de cambiarlo */
export interface Hold {
	scene: number;
	id: string;
	stress: number;
	is_dead: boolean;
	mood?: Mood;
}

interface StageState {
	holds: Hold[];
	/** La cara que pone cada uno mientras actúa */
	faces: Record<string, Mood>;
	/** Pasiva que está volando hacia su hueco */
	landing: { id: string; perk: string } | null;
	/** Tu personaje, que solo se sienta a la mesa para actuar */
	isMyBodyOut: boolean;
	/** Hay algo en marcha o esperando */
	isBusy: boolean;
	/** 1 es lo normal; la cámara lenta del banco de pruebas lo baja */
	speed: number;
}

export const useStageStore = create<StageState>(() => ({
	holds: [],
	faces: {},
	landing: null,
	isMyBodyOut: false,
	isBusy: false,
	speed: 1,
}));

/** La primera escena pendiente manda: es la que se está viendo */
export const holdOf = (holds: Hold[], id: string) => holds.find((hold) => hold.id === String(id));

/** El jugador tal como se tiene que ver ahora mismo */
export function useShown<P extends { id: string; stress: number; is_dead: boolean }>(player: P): P & { stageMood?: Mood } {
	const hold = useStageStore((state) => holdOf(state.holds, player.id));
	const face = useStageStore((state) => state.faces[player.id]);
	return hold || face ? { ...player, stress: (hold ?? player).stress, is_dead: (hold ?? player).is_dead, stageMood: face ?? hold?.mood } : player;
}

/** La pasiva de este jugador que aún no se ha clavado */
export const useLanding = (id: string) => useStageStore((state) => (state.landing?.id === String(id) ? state.landing.perk : null));

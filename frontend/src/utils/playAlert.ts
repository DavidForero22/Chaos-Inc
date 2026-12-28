// src/utils/playAlert.ts
// Un aviso que llega a todas las pestañas abiertas de la web, pero que solo suena en una.

import { playSound, type SoundId } from "./sounds";

/** Lo que tardan como mucho las demás pestañas en enterarse */
const HOLD_MS = 1500;

export function playAlert(id: SoundId) {
	// En una pestaña que aún no se ha tocado el navegador no deja sonar nada: que lo intente otra
	if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
	if (!navigator.locks) return void playSound(id);

	void navigator.locks.request(`aviso-${id}`, { ifAvailable: true }, async (lock) => {
		if (!lock) return;
		void playSound(id);
		await new Promise((done) => setTimeout(done, HOLD_MS));
	});
}

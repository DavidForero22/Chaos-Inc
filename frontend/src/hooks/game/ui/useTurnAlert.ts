// src/hooks/game/ui/useTurnAlert.ts
// Aviso en la pestaña del navegador: si tienes algo que hacer en la partida y estás en otra
// pestaña, el icono alterna con la C explotando y el título lo dice. Al volver, todo como estaba.

import { useEffect } from "react";
import { pageTitle } from "../../../utils/pageTitle.ts";
import { useAuth } from "../../auth/useAuth.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { t } from "../../../i18n/index.ts";

const ALERT_ICON = "/favicon-turn.svg";
const BLINK_MS = 1000;

export function useTurnAlert() {
	const { id: myId } = useAuth();

	// Un texto (y no los datos de la partida) para no reiniciar el parpadeo en cada actualización
	const alert = useGameStore(({ gameData }) => {
		if (!gameData) return null;
		const { me, game } = gameData;
		if (me.is_dead || game.game_over || game.effectively_over || game.ending_soon) return null;
		if (me.combat_state.is_defending_single || me.combat_state.is_defending_multi) return t("game:useTurnAlert.teAtacan");
		if (me.conditions.must_discard) return t("game:useTurnAlert.teHanSaboteado");
		return !!myId && String(game.current_turn) === String(myId) ? t("game:useTurnAlert.teToca") : null;
	});

	useEffect(() => {
		if (!alert) return;

		const icons = [...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')].map((link) => ({
			link,
			href: link.href,
		}));
		let timer: number | undefined;
		let exploding = false;

		const paint = (on: boolean) => {
			exploding = on;
			icons.forEach(({ link, href }) => (link.href = on ? ALERT_ICON : href));
		};
		const stop = () => {
			if (timer === undefined) return;
			window.clearInterval(timer);
			timer = undefined;
			paint(false);
			document.title = pageTitle(window.location.pathname);
		};
		const update = () => {
			if (!document.hidden) return stop();
			if (timer !== undefined) return;
			document.title = `${alert} - Chaos Resources`;
			paint(true);
			timer = window.setInterval(() => paint(!exploding), BLINK_MS);
		};

		update();
		document.addEventListener("visibilitychange", update);
		return () => {
			document.removeEventListener("visibilitychange", update);
			stop();
		};
	}, [alert]);
}

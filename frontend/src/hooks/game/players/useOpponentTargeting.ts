import { useGameStore } from "../../../store/game/useGameStore";
import { useGameUIStore } from "../../../store/game/useGameUIStore";
import type { Opponent, CardInstance } from "../../../types/live-game";
import { t } from "../../../i18n";

/** Qué se le hace al rival con cada carta */
const VERBS: Record<number, string> = {
	get 1() { return t("game:useOpponentTargeting.1"); },
	get 4() { return t("game:useOpponentTargeting.4"); },
	get 6() { return t("game:useOpponentTargeting.6"); },
	get 9() { return t("game:useOpponentTargeting.9"); },
	get 17() { return t("game:useOpponentTargeting.17"); },
};

type NonOpponentTarget = Exclude<CardInstance["target"], "opponent">;

const isOpponentTargetCard = (
	card: CardInstance | null,
): card is CardInstance & { target: "opponent" } =>
	!!card && card.target === "opponent";

const isNonOpponentTargetCard = (
	card: CardInstance | null,
): card is CardInstance & { target: NonOpponentTarget } =>
	!!card && card.target !== "opponent";

export function useOpponentTargeting(
	player: Opponent,
	selectedCard: CardInstance | null,
	isMyTurn: boolean,
) {
	const me = useGameStore((state) => state.gameData?.me);

	const { isSacrificeMode, sacrificeCardId } = useGameUIStore();

	const isCardActive = isMyTurn && selectedCard !== null;
	const isTargetingCard = isOpponentTargetCard(selectedCard);
	const isNonOpponentTarget = isNonOpponentTargetCard(selectedCard);
	const isReviveCard = selectedCard?.card_id === 17;
	const isCleanMode = selectedCard?.card_id === 12 && isMyTurn;

	const isCurrentlyBlocked =
		player.conditions?.is_blocked ?? (player as any).is_blocked ?? false;

	let tooltipMessage = "";
	/** Por qué no se le puede elegir, en dos palabras, para su etiqueta */
	let reason = t("game:useOpponentTargeting.noDisponible");
	let isUnclickable = false;
	let canBeTargeted = false;

	// 1. Condiciones generales (independientes de la carta)
	if (!player.is_online) {
		tooltipMessage = t("game:useOpponentTargeting.esteJugadorEstaDesconectado");
		reason = t("game:useOpponentTargeting.sinConexion");
		isUnclickable = true;
	}

	// 2. Lógica específica según la carta seleccionada
	if (isCardActive && isTargetingCard) {
		if (isReviveCard) {
			// REVIVIR: solo objetivos muertos y conectados
			if (player.is_dead && player.is_online) {
				canBeTargeted = true;
				isUnclickable = false;
				tooltipMessage = t("game:useOpponentTargeting.revivirAEsteJugador");
			} else {
				canBeTargeted = false;
				isUnclickable = true;
				if (!player.is_dead) {
					tooltipMessage = t("game:useOpponentTargeting.soloPuedesRevivirAJugadores");
					reason = t("game:useOpponentTargeting.sigueVivo");
				}
			}
		} else {
			// OTRAS CARTAS: comportamiento original
			if (player.is_dead) {
				tooltipMessage = t("game:useOpponentTargeting.esteJugadorYaEstaDespedido");
				reason = t("game:useOpponentTargeting.despedido");
				isUnclickable = true;
			} else {
				// Validar rango, robo, bloqueo, sabotaje...
				const isAttackCard = selectedCard?.card_id === 1;
				const isPotatoExtraAttack =
					isAttackCard &&
					(me?.turn_limits.single_attack_used ?? false) &&
					(me?.perks.has_potato_launcher ?? false);

				const isOutOfRange =
					isAttackCard &&
					(isPotatoExtraAttack
						? player.distance > 1 // rango forzado a 1
						: !player.is_in_range); // rango normal

				const isUnstealable =
					selectedCard?.card_id === 4 && player.cards_count === 0;
				const isPlayerBlocked =
					selectedCard?.card_id === 6 && isCurrentlyBlocked;
				const isSabotageUntargetable =
					selectedCard?.card_id === 9 && player.cards_count === 0;

				if (!player.is_online) {
					// Ya tiene su motivo
				} else if (isOutOfRange) {
					reason = t("game:useOpponentTargeting.muyLejos");
					tooltipMessage =
						t("game:useOpponentTargeting.esteJugadorEstaDemasiadoLejos");
					isUnclickable = true;
				} else if (isUnstealable) {
					reason = t("game:useOpponentTargeting.sinCartas");
					tooltipMessage = t("game:useOpponentTargeting.esteJugadorNoTieneCartasQue");
					isUnclickable = true;
				} else if (isPlayerBlocked) {
					reason = t("game:useOpponentTargeting.yaBloqueado");
					tooltipMessage = t("game:useOpponentTargeting.esteJugadorYaTieneUnBloqueo");
					isUnclickable = true;
				} else if (isSabotageUntargetable) {
					reason = t("game:useOpponentTargeting.sinCartas");
					tooltipMessage = t("game:useOpponentTargeting.esteJugadorNoTieneCartasQue2");
					isUnclickable = true;
				}

				if (!isUnclickable) {
					canBeTargeted = true;
				}
			}
		}
	} else if (isCardActive && isNonOpponentTarget) {
		tooltipMessage =
			selectedCard?.target === "self"
				? t("game:useOpponentTargeting.estaCartaEsDeAutoUso")
				: t("game:useOpponentTargeting.estaCartaNoSeUsaSobre");
		isUnclickable = true;
	}

	// 3. Modo sacrificio (tiene prioridad sobre todo)
	const isWaitingForSacrifice = isSacrificeMode && sacrificeCardId === null;
	if (isWaitingForSacrifice) {
		tooltipMessage = t("game:useOpponentTargeting.debesElegirUnaCartaPara");
		isUnclickable = true;
		canBeTargeted = false;
	}

	const canCleanGlobally = isCleanMode && !player.is_dead && player.is_online;

	return {
		tooltipMessage,
		reason,
		verb: VERBS[selectedCard?.card_id ?? 0] ?? t("game:useOpponentTargeting.elegir"),
		isUnclickable,
		canBeTargeted,
		isCurrentlyBlocked,
		isWaitingForSacrifice,
		isTargetingCard,
		canCleanGlobally,
	};
}

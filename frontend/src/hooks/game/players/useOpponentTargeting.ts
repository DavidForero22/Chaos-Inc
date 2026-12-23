import { useGameStore } from "../../../store/game/useGameStore";
import { useGameUIStore } from "../../../store/game/useGameUIStore";
import type { Opponent, CardInstance } from "../../../types/live-game";

/** Qué se le hace al rival con cada carta */
const VERBS: Record<number, string> = {
	1: "Atacar",
	4: "Robar",
	6: "Bloquear",
	9: "Sabotear",
	17: "Revivir",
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
	let reason = "No disponible";
	let isUnclickable = false;
	let canBeTargeted = false;

	// 1. Condiciones generales (independientes de la carta)
	if (!player.is_online) {
		tooltipMessage = "Este jugador está desconectado.";
		reason = "Sin conexión";
		isUnclickable = true;
	}

	// 2. Lógica específica según la carta seleccionada
	if (isCardActive && isTargetingCard) {
		if (isReviveCard) {
			// REVIVIR: solo objetivos muertos y conectados
			if (player.is_dead && player.is_online) {
				canBeTargeted = true;
				isUnclickable = false;
				tooltipMessage = "Revivir a este jugador";
			} else {
				canBeTargeted = false;
				isUnclickable = true;
				if (!player.is_dead) {
					tooltipMessage = "Solo puedes revivir a jugadores despedidos.";
					reason = "Sigue vivo";
				}
			}
		} else {
			// OTRAS CARTAS: comportamiento original
			if (player.is_dead) {
				tooltipMessage = "Este jugador ya está despedido.";
				reason = "Despedido";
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
					reason = "Muy lejos";
					tooltipMessage =
						"Este jugador está demasiado lejos para tu rango actual.";
					isUnclickable = true;
				} else if (isUnstealable) {
					reason = "Sin cartas";
					tooltipMessage = "Este jugador no tiene cartas que robar.";
					isUnclickable = true;
				} else if (isPlayerBlocked) {
					reason = "Ya bloqueado";
					tooltipMessage = "Este jugador ya tiene un bloqueo activo.";
					isUnclickable = true;
				} else if (isSabotageUntargetable) {
					reason = "Sin cartas";
					tooltipMessage = "Este jugador no tiene cartas que descartar.";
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
				? "Esta carta es de auto-uso."
				: "Esta carta no se usa sobre oponentes.";
		isUnclickable = true;
	}

	// 3. Modo sacrificio (tiene prioridad sobre todo)
	const isWaitingForSacrifice = isSacrificeMode && sacrificeCardId === null;
	if (isWaitingForSacrifice) {
		tooltipMessage = "Debes elegir una carta para sacrificar antes de atacar.";
		isUnclickable = true;
		canBeTargeted = false;
	}

	const canCleanGlobally = isCleanMode && !player.is_dead && player.is_online;

	return {
		tooltipMessage,
		reason,
		verb: VERBS[selectedCard?.card_id ?? 0] ?? "Elegir",
		isUnclickable,
		canBeTargeted,
		isCurrentlyBlocked,
		isWaitingForSacrifice,
		isTargetingCard,
		canCleanGlobally,
	};
}

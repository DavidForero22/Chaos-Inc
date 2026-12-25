// frontend/src/hooks/game/useCardPlayability.ts
import { useMemo } from "react";
import type { CardInstance, GameData } from "../../../types/live-game";
import {
	PASSIVE_CARD_IDS,
	STACKABLE_PASSIVE_CARD_IDS,
} from "../../../data/game/passiveCards";

export function useCardPlayability(
	gameData: GameData,
	myPlayerId: string,
	isDiscardMode: boolean,
) {
	const { me, game } = gameData;
	const { opponents, current_turn } = game;

	// --- CONDICIONES GLOBALES CALCULADAS UNA SOLA VEZ ---
	const globalConditions = useMemo(() => {
		const isMyTurn = String(current_turn) === String(myPlayerId);

		const incomingAttack = me.combat_state.is_defending_single;
		const hasPendingMultiAttack = me.combat_state.is_defending_multi;

		const hasPendingAttack =
			me.combat_state.is_attacking_single ||
			(isMyTurn && !!game.pending_single_attack_target);
		const isAttackerWaiting =
			me.combat_state.is_attacking_multi ||
			(isMyTurn && (game.pending_multi_attack_targets?.length ?? 0) > 0);
		const hasPendingSabotage =
			!!game.player_pending_sabotage &&
			game.player_pending_sabotage !== myPlayerId;
		const hasLuckChallenge = isMyTurn && !!me.luck_challenge;

		/** Bloqueo total si el jugador está esperando la resolución de cualquier acción */
		const isGlobalActionBlocked =
			hasPendingAttack ||
			isAttackerWaiting ||
			hasPendingSabotage ||
			hasLuckChallenge;
		const anyOpponentHasCards = opponents.some(
			(o) => o.cards_count > 0 && o.is_online,
		);
		const anyoneHasStress =
			opponents.some((o) => !o.is_dead && o.stress > 0) || me.stress > 0;
		const anyOpponentHasPerks = opponents.some(
			(o) =>
				!o.is_dead &&
				o.is_online &&
				(o.perks.has_shield ||
					o.perks.vision_bonus > 0 ||
					o.perks.has_distance ||
					o.perks.has_luck ||
					o.perks.has_storage ||
					o.perks.has_potato_launcher),
		);

		const myActivePerksCount =
			(me.perks.has_shield ? 1 : 0) +
			((me.perks.vision_bonus ?? 0) > 0 ? 1 : 0) +
			(me.perks.has_distance ? 1 : 0) +
			(me.perks.has_storage ? 1 : 0) +
			(me.perks.has_luck ? 1 : 0) +
			(me.perks.has_potato_launcher ? 1 : 0);

		return {
			isMyTurn,
			incomingAttack,
			hasPendingMultiAttack,
			hasPendingAttack,
			isAttackerWaiting,
			hasPendingSabotage,
			hasLuckChallenge,
			isGlobalActionBlocked,
			anyOpponentHasCards,
			anyoneHasStress,
			anyOpponentHasPerks,
			myActivePerksCount,
		};
	}, [
		me,
		opponents,
		current_turn,
		myPlayerId,
		game.pending_single_attack_target,
		game.pending_multi_attack_targets,
		game.player_pending_sabotage,
	]);

	// --- FUNCIÓN EVALUADORA POR CARTA ---
	const evaluateCard = (card: CardInstance) => {
		const {
			isMyTurn,
			incomingAttack,
			hasPendingMultiAttack,
			isGlobalActionBlocked,
			anyOpponentHasCards,
			anyoneHasStress,
			anyOpponentHasPerks,
			myActivePerksCount,
		} = globalConditions;

		const isChaoticCard = card.category === "chaotic";

		const hasPotatoLauncher = me.perks.has_potato_launcher;
		const attackAlreadyUsed = me.turn_limits.single_attack_used;
		const effectiveRange =
			attackAlreadyUsed && hasPotatoLauncher ? 1 : (me.perks.vision_range ?? 1);
		const isAnyOpponentInEffectiveRange = opponents.some(
			(o) => !o.is_dead && o.is_online && o.distance <= effectiveRange,
		);

		// Evaluar si la carta está deshabilitada por reglas de juego usando card_id
		const isHealDisabled = card.card_id === 2 && me.stress <= 0;
		const isAttackDisabled =
			card.card_id === 1 &&
			((attackAlreadyUsed && !hasPotatoLauncher) ||
				!isAnyOpponentInEffectiveRange);

		const isAttackAllDisabled =
			card.card_id === 7 && me.turn_limits.multi_attack_used;
		const isDodgeDisabled =
			card.card_id === 3 && !incomingAttack && !hasPendingMultiAttack;
		const isStealDisabled = card.card_id === 4 && !anyOpponentHasCards;
		const isHealAllDisabled = card.card_id === 8 && !anyoneHasStress;
		const isSabotageDisabled =
			card.card_id === 9 &&
			!opponents.some((o) => !o.is_dead && o.is_online && o.cards_count > 0);
		const isBlockDisabled =
			card.card_id === 6 &&
			!opponents.some((o) => {
				const isBlocked = o.conditions?.is_blocked ?? (o as any).is_blocked;
				return !o.is_dead && o.is_online && !isBlocked;
			});
		const isCleanDisabled = card.card_id === 12 && !anyOpponentHasPerks;

		let isPerkLimitReached = false;
		if (PASSIVE_CARD_IDS.has(card.card_id)) {
			isPerkLimitReached = myActivePerksCount >= 3;
		} else if (STACKABLE_PASSIVE_CARD_IDS.has(card.card_id)) {
			isPerkLimitReached =
				myActivePerksCount >= 3 && (me.perks.vision_bonus ?? 0) === 0;
		}

		const isShieldDisabled =
			(card.card_id === 5 && me.perks.has_shield) || isPerkLimitReached;
		const isVisionDisabled =
			(card.card_id === 10 && (me.perks.vision_bonus ?? 0) >= 2) ||
			isPerkLimitReached;
		const isDistanceDisabled =
			(card.card_id === 11 && me.perks.has_distance) || isPerkLimitReached;
		const isStorageDisabled =
			(card.card_id === 13 && me.perks.has_storage) || isPerkLimitReached;
		const isLuckDisabled =
			(card.card_id === 14 && me.perks.has_luck) || isPerkLimitReached;
		const isChaosPerkDisabled =
			(card.card_id === 16 && me.perks.has_potato_launcher) ||
			isPerkLimitReached;
		const isChaoticAlone = card.category === "chaotic" && me.cards.length <= 1;

		/** No se puede usar revivir si no hay jugadores vivos */
		const isReviveDisabled =
			card.card_id === 17 && !opponents.some((o) => o.is_dead && o.is_online);

		const isCardSpecificDisabled =
			isHealDisabled ||
			isAttackDisabled ||
			isDodgeDisabled ||
			isStealDisabled ||
			isShieldDisabled ||
			isBlockDisabled ||
			isHealAllDisabled ||
			isAttackAllDisabled ||
			isSabotageDisabled ||
			isVisionDisabled ||
			isDistanceDisabled ||
			isCleanDisabled ||
			isStorageDisabled ||
			isLuckDisabled ||
			isChaosPerkDisabled ||
			isChaoticAlone ||
			isReviveDisabled;

		// Evaluar condiciones especiales
		const canUseDodgeNow =
			(incomingAttack || hasPendingMultiAttack) && card.card_id === 3;

		/** La carta se deshabilita si hay un bloqueo global (y no es el momento de esquivar) o si incumple sus reglas específicas */
		const isDisabled =
			(!canUseDodgeNow && isGlobalActionBlocked) || isCardSpecificDisabled;

		/** Evaluar si se puede hacer clic (seleccionar/jugar) */
		const isSelectable = isDiscardMode
			? true
			: (isMyTurn && !isDisabled) || canUseDodgeNow;

		return {
			isDisabled,
			canUseDodgeNow,
			isSelectable,
			globalConditions,
			requiresSacrifice: isChaoticCard,
		};
	};

	return { evaluateCard, globalConditions };
}

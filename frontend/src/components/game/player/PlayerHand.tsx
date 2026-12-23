// frontend/src/components/game/player/PlayerHand.tsx
// Accesibilidad comprobada: SI

import { Card } from "../ui/Card.tsx";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameActions } from "../../../store/game/useGameActions.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { useAuth } from "../../../hooks/auth/useAuth.ts";
import { useCardPlayability } from "../../../hooks/game/players/useCardPlayability.ts";
import type { CardInstance } from "../../../types/live-game.ts";
import styles from "./PlayerHand.module.css";

export function PlayerHand() {
	const { id } = useAuth();

	// --- ESTADO GLOBAL Y UI ---
	const gameData = useGameStore((state) => state.gameData);
	const reactToAttack = useGameActions((state) => state.reactToAttack);
	const reactToMultiAttack = useGameActions(
		(state) => state.reactToMultiAttack,
	);
	const isActionLocked = useGameActions((state) => state.isActionLocked);

	const {
		isDiscardMode,
		cardsToDiscard,
		toggleDiscardCard,
		selectedCardId,
		setSelectedCardId,
		isSacrificeMode,
		setSacrificeMode,
		setSacrificeCard,
		clearSacrifice,
		sacrificeCardId,
	} = useGameUIStore();

	const { evaluateCard, globalConditions } = useCardPlayability(
		gameData!,
		id!,
		isDiscardMode,
	);

	if (!gameData || !id) return null;
	const { me } = gameData;

	// --- MANEJADOR DE CLIC CENTRALIZADO DE LA CARTA ---
	const handleCardClick = (card: CardInstance) => {
		if (isActionLocked) return;

		if (isDiscardMode) {
			const maxCards = me.conditions.must_discard ? 1 : undefined;
			toggleDiscardCard(card.id, maxCards);
			return;
		}

		// Si esta en modo sacrificio
		if (isSacrificeMode) {
			// Si el clic es en la misma carta caótica que estábamos seleccionando
			if (selectedCardId === card.id) {
				clearSacrifice();
				setSelectedCardId(null);
				return;
			}

			// Si es otra carta caótica, cambiar la carta caótica seleccionada
			if (card.category === "chaotic") {
				setSelectedCardId(card.id);
				setSacrificeCard(null);
				return;
			}

			// Carta normal (candidata a sacrificio)
			if (sacrificeCardId === card.id) {
				// Desmarcar si ya estaba seleccionada
				setSacrificeCard(null);
			} else {
				// Marcar como carta a sacrificar
				setSacrificeCard(card.id);
			}
			return;
		}

		const {
			hasPendingMultiAttack,
			isMyTurn,
			hasLuckChallenge,
			isAttackerWaiting,
		} = globalConditions;
		const { canUseDodgeNow } = evaluateCard(card);

		if (canUseDodgeNow) {
			if (hasPendingMultiAttack) {
				reactToMultiAttack("dodge", card.id);
			} else {
				reactToAttack("dodge", card.id);
			}
			return;
		}

		if (!isMyTurn || hasLuckChallenge || isAttackerWaiting) return;

		// Si la carta es caótica y hay al menos otra carta en mano
		if (card.category === "chaotic") {
			const hasOtherCards = me.cards.length > 1;
			if (!hasOtherCards) {
				return;
			}
			// Entrar en modo sacrificio
			setSacrificeMode(true);
			setSelectedCardId(card.id);
			setSacrificeCard(null);
			return;
		}

		setSelectedCardId(selectedCardId === card.id ? null : card.id);
	};

	// Cuánto se aparta cada carta del centro del abanico; con la mano llena se abre menos
	const middle = (me.cards.length - 1) / 2;
	const spread = Math.min(1, 2.5 / Math.max(middle, 1));

	return (
		<ul className={styles.hand} aria-label="Tu mano de cartas">
			{me.cards.length === 0 && <li className={styles.empty}>Sin cartas</li>}
			{me.cards.map((card, i) => {
				const { isSelectable: normalSelectable, canUseDodgeNow } = evaluateCard(card);
				const isSelected = selectedCardId === card.id;

				// En modo sacrificio se puede elegir cualquier carta que no sea caótica
				const isSelectable = (isSacrificeMode && card.category !== "chaotic") || normalSelectable;

				return (
					<li
						key={card.id}
						className={`${styles.slot} ${isSelected || canUseDodgeNow ? styles.selected : ""}`}
						style={{ "--lejos": (i - middle) * spread } as React.CSSProperties}
					>
						<Card
							card={card}
							isSelectable={isSelectable}
							isSelected={!isDiscardMode && isSelected}
							isHighlighted={!isDiscardMode && canUseDodgeNow}
							isMarkedForDiscard={isDiscardMode && cardsToDiscard.includes(card.id)}
							isSacrificeSelected={sacrificeCardId === card.id}
							isCrowded={me.cards.length > 6}
							onClick={() => {
								if (isSelectable) handleCardClick(card);
							}}
						/>
					</li>
				);
			})}
		</ul>
	);
}

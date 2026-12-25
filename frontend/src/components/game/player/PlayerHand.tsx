// frontend/src/components/game/player/PlayerHand.tsx
// Accesibilidad comprobada: SI

import { useEffect, useRef } from "react";
import { Card } from "../ui/Card.tsx";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameActions } from "../../../store/game/useGameActions.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { useAuth } from "../../../hooks/auth/useAuth.ts";
import { useCardPlayability } from "../../../hooks/game/players/useCardPlayability.ts";
import { useHandCarousel } from "../../../hooks/game/players/useHandCarousel.ts";
import type { CardInstance } from "../../../types/live-game.ts";
import styles from "./PlayerHand.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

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
		isInfoMode,
		setIsHandOpen,
	} = useGameUIStore();

	const { evaluateCard, globalConditions } = useCardPlayability(
		gameData!,
		id!,
		isDiscardMode,
	);

	const cards = gameData?.me.cards ?? [];
	const {
		zoneRef,
		probeRef,
		listRef,
		isOpen,
		isSpread,
		overflows,
		edges,
		page,
		reveal,
		listEvents,
	} = useHandCarousel(cards.length, `${styles.hand} ${styles.strip}`);
	const openRef = useRef<HTMLButtonElement>(null);
	const closeRef = useRef<HTMLButtonElement>(null);

	// Para descartar hay que comparar: la mano se despliega sola y se recoge al terminar
	useEffect(() => {
		setIsHandOpen(isDiscardMode && overflows);
	}, [isDiscardMode, overflows, setIsHandOpen]);
	useEffect(() => () => setIsHandOpen(false), [setIsHandOpen]);

	// Si te atacan, se recoge para que veas la mesa
	const isDefending =
		!!gameData?.me.combat_state.is_defending_single || !!gameData?.me.combat_state.is_defending_multi;
	useEffect(() => {
		if (isDefending) setIsHandOpen(false);
	}, [isDefending, setIsHandOpen]);

	// La carta elegida, o con la que puedes esquivar, no puede quedarse fuera de la vista
	const keyCardId = gameData
		? (selectedCardId ?? cards.find((card) => evaluateCard(card).canUseDodgeNow)?.id)
		: undefined;
	useEffect(() => {
		if (keyCardId && overflows && !isSpread) reveal(keyCardId);
	}, [keyCardId, overflows, isSpread, reveal]);

	useEffect(() => {
		if (!isOpen) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== "Escape" || document.querySelector("[role=dialog]")) return;
			setIsHandOpen(false);
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [isOpen, setIsHandOpen]);

	if (!gameData || !id) return null;
	const { me } = gameData;

	const openHand = () => {
		setIsHandOpen(true);
		requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
	};
	const closeHand = () => {
		setIsHandOpen(false);
		requestAnimationFrame(() => openRef.current?.focus({ preventScroll: true }));
	};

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

	/** Elegida la carta, se recoge la mano para ver a los rivales; una caótica aún pide sacrificio */
	const pickCard = (card: CardInstance) => {
		handleCardClick(card);
		if (isOpen && !isDiscardMode && !isInfoMode && card.category !== "chaotic") setIsHandOpen(false);
	};

	// Cuánto se aparta cada carta del centro del abanico; con la mano llena se abre menos
	const middle = (cards.length - 1) / 2;
	const spread = Math.min(1, 2.5 / Math.max(middle, 1));

	const layout = isSpread ? styles.spread : overflows ? styles.strip : styles.fan;

	return (
		<div ref={zoneRef} className={styles.zone}>
			<span ref={probeRef} className={styles.probe} aria-hidden="true" />

			{isSpread && (
				<>
					<div className={`${styles.veil} ${isOpen ? "" : styles.leaving}`} aria-hidden="true" onClick={() => setIsHandOpen(false)} />
					<button
						ref={closeRef}
						type="button"
						className={`${styles.close} ${isOpen ? "" : styles.leaving}`}
						onClick={closeHand}
						aria-label={t("game:playerHand.recogerLasCartas")}
					>
						✕
					</button>
				</>
			)}

			<ul
				ref={listRef}
				className={`${styles.hand} ${layout}`}
				data-left={edges.left || undefined}
				data-right={edges.right || undefined}
				aria-label={t("game:playerHand.tuManoDeCartas")}
				{...listEvents}
			>
				{cards.length === 0 && <li className={styles.empty}>{t("game:playerHand.sinCartas")}</li>}
				{cards.map((card, i) => {
					const { isSelectable: normalSelectable, canUseDodgeNow } = evaluateCard(card);
					const isSelected = selectedCardId === card.id;

					// En modo sacrificio se puede elegir cualquier carta que no sea caótica
					const isSelectable = (isSacrificeMode && card.category !== "chaotic") || normalSelectable;

					return (
						<li
							key={card.id}
							data-slot={card.id}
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
								onClick={() => {
									if (isSelectable) pickCard(card);
								}}
							/>
						</li>
					);
				})}
			</ul>

			{overflows && (
				<>
					{([-1, 1] as const).map((direction) => {
						const isShown = !isSpread && (direction < 0 ? edges.left : edges.right);
						return (
							<button
								key={direction}
								type="button"
								className={`${styles.arrow} ${direction < 0 ? styles.before : styles.after} ${isShown ? styles.shown : ""}`}
								onClick={() => page(direction)}
								aria-label={direction < 0 ? t("game:playerHand.cartasAnteriores") : t("game:playerHand.cartasSiguientes")}
								aria-hidden={!isShown}
								tabIndex={isShown ? undefined : -1}
							>
								<svg viewBox="0 0 12 20" aria-hidden="true">
									<path d={direction < 0 ? "M10 2 2 10l8 8" : "m2 2 8 8-8 8"} />
								</svg>
							</button>
						);
					})}
					<button
						ref={openRef}
						type="button"
						className={`${styles.open} ${isOpen ? styles.leaving : ""}`}
						onClick={openHand}
						aria-expanded={isOpen}
						aria-label={t("game:playerHand.verLasCartas", { count: cards.length })}
					><RichText text="game:playerHand.verLas" values={{ count: cards.length }} parts={[<b />]} /></button>
				</>
			)}
		</div>
	);
}

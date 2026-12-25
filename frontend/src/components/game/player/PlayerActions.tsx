// src/components/game/player/PlayerActions.tsx
// Accesibilidad comprobada: SI

import { useCallback, useEffect } from "react";
import { usePlayerActions } from "../../../hooks/game/players/usePlayerActions.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { returnFocusToHand } from "../../../utils/gameFocus.ts";
import styles from "./PlayerActions.module.css";
import { t } from "../../../i18n/index.ts";

export function PlayerActions() {
	const actions = usePlayerActions();
	const selectedCardId = useGameUIStore((state) => state.selectedCardId);
	const marked = useGameUIStore((state) => state.cardsToDiscard.length + state.perksToDiscard.length);
	const setSelectedCardId = useGameUIStore((state) => state.setSelectedCardId);
	const clearSacrifice = useGameUIStore((state) => state.clearSacrifice);
	const hasSelectedCard = selectedCardId !== null;

	const { isReady } = actions;
	const isDefending = isReady && (actions.me.combat_state.is_defending_single || actions.hasPendingMultiAttack);
	const isInfoMode = isReady && actions.isInfoMode;

	// Si entra un ataque, se deja de consultar cartas
	useEffect(() => {
		if (isInfoMode && isDefending) useGameUIStore.getState().setIsInfoMode(false);
	}, [isInfoMode, isDefending]);

	// Soltar la carta elegida: el foco vuelve a ella
	const cancelCard = useCallback(() => {
		const id = useGameUIStore.getState().selectedCardId;
		setSelectedCardId(null);
		clearSacrifice();
		if (id) document.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)?.focus();
	}, [setSelectedCardId, clearSacrifice]);

	useEffect(() => {
		if (!hasSelectedCard) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !document.querySelector("[role=dialog]")) cancelCard();
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [hasSelectedCard, cancelCard]);

	if (!isReady) return null;

	const {
		me,
		isDiscardMode,
		isOverLimit,
		canEndTurn,
		canDiscard,
		canUseCard,
		isConfirmDisabled,
		hasPendingMultiAttack,
		isGlobalLoading,
		handleConfirmDiscard,
		handleUseCard,
		reactToAttack,
		reactToMultiAttack,
		endTurn,
		setIsDiscardMode,
		setIsInfoMode,
		clearDiscardSelection,
	} = actions;

	const isDead = me.is_dead;
	const spare = me.cards.length - me.max_hand_size;
	const selectedCard = me.cards.find((c) => c.id === selectedCardId);

	const renderButtons = () => {
		if (isDefending) {
			return (
				<button
					type="button"
					className={`${styles.button} ${styles.danger}`}
					onClick={async () => {
						setIsInfoMode(false);
						if (me.combat_state.is_defending_single || !hasPendingMultiAttack) await reactToAttack("accept");
						else await reactToMultiAttack("accept");
						returnFocusToHand();
					}}
					disabled={isGlobalLoading}
					aria-busy={isGlobalLoading}
				>{t("game:playerActions.asumirDano")}</button>
			);
		}

		if (isDiscardMode) {
			return (
				<>
					{!me.conditions.must_discard && (
						<button type="button" className={styles.button} onClick={() => {
								clearDiscardSelection();
								returnFocusToHand();
							}} disabled={isGlobalLoading}>{t("game:playerActions.cancelar")}</button>
					)}
					<button
						type="button"
						className={`${styles.button} ${styles.danger}`}
						onClick={() => handleConfirmDiscard().then(returnFocusToHand)}
						disabled={isConfirmDisabled}
						aria-busy={isGlobalLoading}
					>
						{isGlobalLoading ? t("game:playerActions.unMomento") : marked > 0 ? t("game:playerActions.descartar", { marked }) : t("game:playerActions.descartar2")}
					</button>
				</>
			);
		}

		if (selectedCard) {
			return (
				<>
					<button type="button" className={styles.button} onClick={cancelCard}>{t("game:playerActions.cancelar")}</button>
					{selectedCard.target !== "opponent" && (
						<button type="button" className={`${styles.button} ${styles.main}`} onClick={() => handleUseCard().then(returnFocusToHand)} disabled={!canUseCard}>{t("game:playerActions.usarCarta")}</button>
					)}
				</>
			);
		}

		return (
			<>
				<button
					type="button"
					className={styles.button}
					onClick={() => setIsInfoMode(!isInfoMode)}
					disabled={isGlobalLoading || isDead}
					aria-pressed={isInfoMode}
				>
					{isInfoMode ? t("game:playerActions.dejarDeVer") : t("game:playerActions.verCarta")}
				</button>
				<button
					type="button"
					className={`${styles.button} ${spare > 0 ? styles.main : ""}`}
					onClick={() => {
						setIsDiscardMode(true);
						returnFocusToHand();
					}}
					disabled={!canDiscard || isInfoMode || isDead}
				>{t("game:playerActions.descartar2")}{spare > 0 && canDiscard && <small>{t("game:playerActions.teSobran", { count: spare })}</small>}
				</button>
				<button
					type="button"
					className={`${styles.button} ${styles.main}`}
					data-end-turn
					onClick={() => {
						// Al pulsarlo se desactiva, antes de que conteste el servidor
						returnFocusToHand();
						void endTurn().then(returnFocusToHand);
					}}
					disabled={!canEndTurn || isInfoMode || isDead}
					title={isOverLimit ? t("game:playerActions.debesDescartarCartasAntesDe") : undefined}
				>{t("game:playerActions.terminarTurno")}</button>
			</>
		);
	};

	return (
		<section aria-label={t("game:playerActions.controlesPrincipalesDelTurno")} className={styles.actions}>
			{renderButtons()}
		</section>
	);
}

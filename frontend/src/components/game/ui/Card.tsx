// src/components/game/ui/Card.tsx
// Accesibilidad comprobada: SI

import { useState } from "react";
import type { CardInstance, CardIconType } from "../../../types/live-game";
import { CardInfoModal } from "../overlays/CardInfoModal.tsx";
import styles from "./Card.module.css";

// Iconos
import { GiHealthNormal } from "react-icons/gi";
import { FaFileImage, FaRunning, FaTrash, FaUser } from "react-icons/fa";
import { BsBackpack2Fill } from "react-icons/bs";
import { FaUsers } from "react-icons/fa6";
import { RiSwordFill } from "react-icons/ri";
import { IoIosLock } from "react-icons/io";
import { IoHandLeftSharp } from "react-icons/io5";
import { ImTarget } from "react-icons/im";
import { HiUsers } from "react-icons/hi";

import { usePlayerActions } from "../../../hooks/game/players/usePlayerActions.ts";
import { t } from "../../../i18n/index.ts";

// Diccionario para renderizar dinámicamente los iconos que manda el servidor
const ICON_MAP: Record<CardIconType, React.ElementType> = {
	attack: RiSwordFill,
	heal: GiHealthNormal,
	dodge: FaRunning,
	block: IoIosLock,
	steal: IoHandLeftSharp,
	discard: FaTrash,
	perk: BsBackpack2Fill,
	self: FaUser,
	opponent: ImTarget,
	opponents: HiUsers,
	all: FaUsers,
};

interface CardProps {
	card: CardInstance;
	isSelectable?: boolean;
	isSelected?: boolean;
	isHighlighted?: boolean;
	isMarkedForDiscard?: boolean;
	onClick?: () => void;
	isSacrificeSelected?: boolean;
}

/** Color de la cabecera según el tipo de carta */
const toneOf = (card: CardInstance) =>
	card.category === "chaotic" ? styles.chaotic : (styles[card.type] ?? styles.default);

export function Card({
	card,
	isSelectable = false,
	isSelected = false,
	isHighlighted = false,
	isMarkedForDiscard = false,
	isSacrificeSelected = false,
	onClick,
}: CardProps) {
	const [showInfo, setShowInfo] = useState(false);
	const { isDiscardMode, isInfoMode } = usePlayerActions();

	let stateClass = "";
	if (isMarkedForDiscard) stateClass = styles.markedForDiscard;
	else if (isSacrificeSelected) stateClass = styles.sacrificeSelected;
	else if (isSelected && !isDiscardMode && !isInfoMode)
		stateClass = styles.selected;
	else if (isHighlighted && !isDiscardMode && !isInfoMode)
		stateClass = styles.highlighted;
	else if (isDiscardMode && isSelectable) stateClass = styles.discardMode;
	else if (isInfoMode) stateClass = styles.infoMode;

	const isInteractive = isSelectable || isInfoMode;
	const handleCardClick = () => {
		if (isInfoMode) setShowInfo(true);
		else if (isSelectable && onClick) onClick();
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (isInteractive && (e.key === "Enter" || e.key === " ")) {
			e.preventDefault();
			handleCardClick();
		}
	};

	const ariaLabel = `${card.name}. ${card.description}. ${isMarkedForDiscard ? t("game:card.marcadaParaDescartar") : ""} ${isSelected ? t("game:card.seleccionada") : ""}`;

	return (
		<>
			{/* Es un botón cuando se puede usar, y solo entonces responde y recibe el foco */}
			{/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
			<div
				data-card={card.id}
				className={`${styles.card} ${toneOf(card)} ${isInteractive ? styles.interactable : styles.off} ${stateClass}`}
				onClick={isInteractive ? handleCardClick : undefined}
				onKeyDown={handleKeyDown}
				role={isInteractive ? "button" : "article"}
				// eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
				tabIndex={isInteractive ? 0 : undefined}
				aria-label={ariaLabel}
				aria-pressed={isSelectable ? isSelected : undefined}
				title={card.description}
			>
				<div className={`${styles.name} ${card.name.length > 11 ? styles.long : ""}`} aria-hidden="true">
					<span>{card.name}</span>
				</div>

				<div className={styles.art}>
					{card.image ? (
						<img src={`/cards/${card.image}`} alt="" draggable={false} />
					) : (
						<FaFileImage size={24} aria-hidden="true" />
					)}
				</div>

				<div className={styles.icons} aria-hidden="true">
					{card.icons?.map((iconKey, index) => {
						const Icon = ICON_MAP[iconKey];
						return Icon ? <Icon key={`${iconKey}-${index}`} /> : null;
					})}
				</div>

				{isMarkedForDiscard && (
					<span className={styles.cross} aria-hidden="true">
						✕
					</span>
				)}
			</div>

			{showInfo && (
				<CardInfoModal card={card} onClose={() => setShowInfo(false)} />
			)}
		</>
	);
}

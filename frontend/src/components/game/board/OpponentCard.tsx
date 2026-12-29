// src/components/game/board/OpponentCard.tsx
// Un rival sentado a la mesa: su personaje y su cartel.
// Accesibilidad comprobada: SI

import { useState } from "react";
import { FaMapMarkerAlt } from "react-icons/fa";
import { IoIosLock } from "react-icons/io";
import { TbCards } from "react-icons/tb";
import { FaAnglesUp } from "react-icons/fa6";
import type { CardInstance, Opponent } from "../../../types/live-game.ts";
import type { PerkSlot } from "../../../hooks/game/players/useDisplayPerks.ts";
import { useOpponentPerks } from "../../../hooks/game/players/useOpponentPerks.ts";
import { useOpponentTargeting } from "../../../hooks/game/players/useOpponentTargeting.ts";
import { useMediaQuery } from "../../../hooks/ui/useMediaQuery.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useLanding, useShown } from "../../../store/game/useStageStore.ts";
import { ROLE_LABELS } from "../../../data/game/roles.ts";
import { SeatedCharacter } from "../animations/SeatedCharacter.tsx";
import type { Mood } from "../../character/pieces.ts";
import { useGameLab } from "../lab/GameLabContext.ts";
import { CardInfoModal } from "../overlays/CardInfoModal.tsx";
import { RivalInfoModal } from "../overlays/RivalInfoModal.tsx";
import { StateNote } from "../ui/StateNote.tsx";
import { EnergyBar } from "../ui/EnergyBar.tsx";
import styles from "./OpponentCard.module.css";
import { t } from "../../../i18n/index.ts";

interface OpponentCardProps {
	player: Opponent;
	isMyTurn: boolean;
	selectedCard: CardInstance | null;
	onAction: (targetId: string, isOnline: boolean, perkKey?: string) => void;
}

/** Pantallas en las que los dibujos de las pasivas no llegan a 24 px: en su lugar va un contador */
const SMALL_PERKS =
	"(max-height: 425px) and (orientation: landscape), (min-width: 760px) and (max-width: 920px), (max-width: 759px) and (orientation: landscape)";

/** El servidor no manda el máximo de los rivales; solo el Jefe, que es público, aguanta 5 */
const maxStressOf = (player: Opponent) => player.max_stress ?? (player.role === "boss" ? 5 : 4);

export function OpponentCard({ player: actual, isMyTurn, selectedCard, onAction }: OpponentCardProps) {
	// Lo que se ve espera a su animación; a quién se puede apuntar, no
	const player = useShown(actual);
	const landing = useLanding(player.id);
	const perks = useOpponentPerks(player).filter((slot) => !slot.isEmpty);
	const lab = useGameLab();
	const [infoCard, setInfoCard] = useState<CardInstance | null>(null);
	const [isFileOpen, setIsFileOpen] = useState(false);
	const countPerks = useMediaQuery(SMALL_PERKS);

	const currentTurn = useGameStore((state) => state.gameData?.game?.current_turn);
	const isDefending = useGameStore(
		(state) =>
			!!state.gameData?.me.combat_state.is_defending_single || !!state.gameData?.me.combat_state.is_defending_multi,
	);
	const hasTurn = String(currentTurn) === String(player.id) && !player.is_dead;

	const {
		tooltipMessage,
		reason,
		verb,
		isUnclickable,
		canBeTargeted,
		isCurrentlyBlocked,
		isWaitingForSacrifice,
		isTargetingCard,
		canCleanGlobally,
	} = useOpponentTargeting(actual, selectedCard, isMyTurn);

	const max = maxStressOf(player);
	const isCleaning = selectedCard?.card_id === 12;

	// Si no le pasa nada, pone el gesto que haya elegido
	let mood: Mood | undefined;
	if (player.stageMood) mood = player.stageMood;
	else if (player.is_dead) mood = "despedido";
	else if (player.stress >= max - 1) mood = "agobiado";

	const isAiming = isTargetingCard && isMyTurn && !isWaitingForSacrifice;
	let tag = "";
	if (isAiming && isCleaning) tag = perks.length === 0 ? t("game:opponentCard.sinPasivas") : "";
	else if (isAiming) tag = canBeTargeted ? verb : reason;
	else if (hasTurn) tag = isDefending ? t("game:opponentCard.teAtaca") : t("game:opponentCard.leToca");
	else if (!player.is_online) tag = t("game:opponentCard.sinConexion");

	const status = player.is_dead
		? t("game:opponentCard.despedido")
		: !player.is_online
			? t("game:opponentCard.desconectado")
			: isCurrentlyBlocked
				? t("game:opponentCard.bloqueado")
				: t("game:opponentCard.activo");
	const role = player.role === "hidden" ? t("game:opponentCard.rolDesconocido") : ROLE_LABELS[player.role];

	const className = [
		styles.rival,
		hasTurn && styles.turn,
		player.is_dead && styles.fired,
		!player.is_online && !player.is_dead && styles.away,
		isAiming && !isCleaning && (canBeTargeted ? styles.valid : styles.invalid),
		isAiming && isCleaning && perks.length === 0 && styles.invalid,
	]
		.filter(Boolean)
		.join(" ");

	const handlePerk = (slot: PerkSlot) => {
		if (canCleanGlobally) {
			onAction(player.id, player.is_online, slot.id);
			return;
		}
		if (slot.cardType === undefined) return;
		setInfoCard({
			id: slot.id,
			card_id: 0,
			type: "perk",
			target: "none",
			base_name: t("game:opponentCard.pasiva"),
			name: slot.name ?? slot.title,
			description: slot.title,
			lore: slot.lore || "",
			icons: [],
			category: "normal",
		});
	};

	return (
		<article data-lab-player={player.id} data-target={canBeTargeted || canCleanGlobally || undefined} className={className}>
			<span className="sr-only">{t("game:opponentCard.jugadorRolEstado", { name: player.name, role, status, tooltipMessage })}</span>

			{/* Todo el rival se pulsa: con una carta elegida se le apunta; si no, se abre su ficha */}
			{canBeTargeted && !isCleaning && !isUnclickable ? (
				<button
					type="button"
					data-pick
					className={styles.hit}
					aria-label={t("game:opponentCard.apuntarA", { verb, name: player.name })}
					onClick={() => onAction(player.id, player.is_online)}
				/>
			) : (
				<button
					type="button"
					className={styles.hit}
					aria-label={t("game:opponentCard.verFicha", { name: player.name })}
					aria-haspopup="dialog"
					onClick={() => setIsFileOpen(true)}
				/>
			)}

			<SeatedCharacter look={player.look} mood={mood} className={styles.figure} />

			<div data-plate className={styles.plate}>
				<div className={styles.row}>
					<h2 className={styles.name}>{player.name}</h2>
					{player.role === "boss" && <span className={styles.boss}>{t("game:opponentCard.jefe")}</span>}
				</div>

				{player.is_dead ? (
					<p>{player.role !== "boss" && player.role !== "hidden" ? t("game:opponentCard.despedidoEra", { role }) : t("game:opponentCard.despedido")}</p>
				) : (
					<>
						<div className={styles.row}>
							<EnergyBar stress={player.stress} max={max} />
						</div>
						<div className={styles.row}>
							<span className={styles.fact} title={t("game:opponentCard.cartasEnLaMano")}>
								<TbCards aria-hidden="true" />
								<span className="sr-only">{t("game:opponentCard.cartas")}{" "}</span>
								{player.cards_count}
							</span>
							<span className={styles.fact} title={t("game:opponentCard.distanciaHastaTi")}>
								<FaMapMarkerAlt aria-hidden="true" />
								<span className="sr-only">{t("game:opponentCard.distancia")}{" "}</span>
								<span className="sr-only">{player.distance}</span>
								<span aria-hidden="true">{t("game:opponentCard.aDistancia", { distance: player.distance })}</span>
							</span>
							{isCurrentlyBlocked && (
								<StateNote
									title={t("game:opponentCard.nombreBloqueado", { name: player.name })}
									hint={t("game:opponentCard.leHanPuestoLaxanteEnEl")}
									className={styles.lock}
								>
									<IoIosLock aria-hidden="true" />
								</StateNote>
							)}
						</div>
					</>
				)}
				{!player.is_dead && perks.length > 0 && countPerks && (
					<button
						type="button"
						data-pick={canCleanGlobally || undefined}
						data-perk-count
						className={`${styles.count} ${canCleanGlobally ? styles.perkTarget : ""}`}
						aria-label={
							canCleanGlobally
								? t("game:opponentCard.elegirPasiva", { name: player.name })
								: t("game:opponentCard.numeroPasivas", { name: player.name, n: perks.length })
						}
						aria-haspopup="dialog"
						onClick={() => setIsFileOpen(true)}
					>
						<FaAnglesUp aria-hidden="true" />
						{perks.length}
					</button>
				)}
				{!player.is_dead && perks.length > 0 && !countPerks && (
					<span className={styles.perks}>
						{perks.map((slot) => (
							<button
								key={slot.id}
								type="button"
								data-pick={canCleanGlobally || undefined}
								data-perk={slot.id}
								data-landing={landing === slot.id || undefined}
								className={`${styles.perk} ${canCleanGlobally ? styles.perkTarget : ""}`}
								aria-label={
									canCleanGlobally
										? t("game:opponentCard.quitarALaPasiva", { name: player.name, name2: slot.name })
										: t("game:opponentCard.verLaPasivaDe", { name: slot.name, name2: player.name })
								}
								title={slot.name}
								onClick={() => handlePerk(slot)}
							>
								<img src={slot.image} alt="" draggable={false} />
							</button>
						))}
					</span>
				)}
				{tag && <span className={styles.tag}>{tag}</span>}
			</div>

			{lab.renderOpponentExtra?.(player)}

			{infoCard && <CardInfoModal card={infoCard} onClose={() => setInfoCard(null)} />}
			{isFileOpen && (
				<RivalInfoModal
					player={player}
					perks={perks}
					max={max}
					mood={mood}
					hasTurn={hasTurn}
					isBlocked={isCurrentlyBlocked}
					onRemove={
						canCleanGlobally
							? (perkKey) => {
									setIsFileOpen(false);
									onAction(player.id, player.is_online, perkKey);
								}
							: undefined
					}
					onClose={() => setIsFileOpen(false)}
				/>
			)}
		</article>
	);
}

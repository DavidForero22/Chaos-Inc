// src/components/game/overlays/RivalInfoModal.tsx
// La ficha de empleado de un rival: quién es, cómo va, qué le pasa y qué hace cada pasiva que lleva.
// Accesibilidad comprobada: SI

import { useId, type ReactNode } from "react";
import { FaBolt, FaBriefcase, FaUserSlash } from "react-icons/fa";
import { FaHourglassHalf, FaPlugCircleXmark } from "react-icons/fa6";
import { IoIosLock } from "react-icons/io";
import type { Opponent } from "../../../types/live-game.ts";
import type { PerkSlot } from "../../../hooks/game/players/useDisplayPerks.ts";
import { ROLE_LABELS } from "../../../data/game/roles.ts";
import { Character } from "../../character/Character.tsx";
import { frameOf, Photo } from "../../character/Photo.tsx";
import type { Mood } from "../../character/pieces.ts";
import { CloseButton, MatchDialog } from "./MatchDialog.tsx";
import styles from "./RivalInfoModal.module.css";
import { t } from "../../../i18n/index.ts";

const MAX_PERKS = 3;

/** Lo que hace cada pasiva, contado desde fuera: en la mano se explica en segunda persona */
const EFFECTS: Record<string, (player: Opponent) => string> = {
	has_shield: () => t("game:rivalInfo.has_shield"),
	has_distance: () => t("game:rivalInfo.has_distance"),
	has_storage: () => t("game:rivalInfo.has_storage"),
	has_luck: () => t("game:rivalInfo.has_luck"),
	has_potato_launcher: () => t("game:rivalInfo.has_potato_launcher"),
	vision_bonus: (player) => t("game:rivalInfo.vision_bonus", { n: player.perks.vision_bonus }),
};

interface RivalInfoModalProps {
	player: Opponent;
	perks: PerkSlot[];
	/** Energía con la que empieza */
	max: number;
	mood?: Mood;
	hasTurn: boolean;
	isBlocked: boolean;
	/** Con Recorte elegido, cada pasiva se puede quitar desde aquí */
	onRemove?: (perkKey: string) => void;
	onClose: () => void;
}

export function RivalInfoModal({ player, perks, max, mood, hasTurn, isBlocked, onRemove, onClose }: RivalInfoModalProps) {
	const id = useId();
	const energy = Math.max(0, max - player.stress);

	let role = t("game:rivalInfo.rolSinDescubrir");
	if (player.role !== "hidden") {
		role = ROLE_LABELS[player.role];
		if (player.is_dead && player.role !== "boss") role = t("game:rivalInfo.era", { role });
	}

	const states: { key: string; icon: ReactNode; tone: string; name: string; hint: string }[] = [];
	if (player.is_dead) {
		states.push({ key: "dead", icon: <FaUserSlash />, tone: styles.bad, name: t("game:rivalInfo.despedido"), hint: t("game:rivalInfo.despedidoHint") });
	} else {
		if (hasTurn) states.push({ key: "turn", icon: <FaHourglassHalf />, tone: styles.turn, name: t("game:rivalInfo.suTurno"), hint: t("game:rivalInfo.suTurnoHint") });
		if (player.conditions?.acting_boss) states.push({ key: "acting", icon: <FaBriefcase />, tone: styles.turn, name: t("game:rivalInfo.enFunciones"), hint: t("game:rivalInfo.enFuncionesHint") });
		if (isBlocked) states.push({ key: "blocked", icon: <IoIosLock />, tone: styles.bad, name: t("game:rivalInfo.bloqueado"), hint: t("game:opponentCard.leHanPuestoLaxanteEnEl") });
		if (energy === 1) states.push({ key: "low", icon: <FaBolt />, tone: styles.bad, name: t("game:rivalInfo.alLimite"), hint: t("game:rivalInfo.alLimiteHint") });
	}
	if (!player.is_online && !player.is_dead) {
		states.push({ key: "away", icon: <FaPlugCircleXmark />, tone: "", name: t("game:rivalInfo.sinConexion"), hint: t("game:rivalInfo.sinConexionHint") });
	}

	return (
		<MatchDialog onClose={onClose} labelledBy={`${id}-title`} dim="light" className={styles.sheet}>
			<div className={styles.close}>
				<CloseButton onClick={onClose} />
			</div>

			<div className={styles.content}>
				<div className={styles.who}>
					{frameOf(player.look) === "base" ? (
						<div className={styles.photo}>
							<Character look={player.look} mood={mood} view="table" />
						</div>
					) : (
						<Photo look={player.look} mood={mood} frame="full" className={styles.framed} />
					)}
					<div className={styles.title}>
						<h2 id={`${id}-title`}>{player.name}</h2>
						<p>{role}</p>
					</div>
				</div>

				{!player.is_dead && (
					<dl className={styles.facts}>
						<div>
							<dt>{t("game:rivalInfo.energia")}</dt>
							<dd>{t("game:rivalInfo.energiaDe", { energy, max })}</dd>
						</div>
						<div>
							<dt>{t("game:rivalInfo.cartas")}</dt>
							<dd>{player.cards_count}</dd>
						</div>
						<div>
							<dt>{t("game:rivalInfo.distancia")}</dt>
							<dd>
								{player.is_in_range
									? t("game:rivalInfo.leLlegas", { distance: player.distance })
									: t("game:rivalInfo.noLeLlegas", { distance: player.distance })}
							</dd>
						</div>
					</dl>
				)}

				<div className={styles.details}>
					<section>
						<h3>{t("game:rivalInfo.estado")}</h3>
						{states.length === 0 ? (
							<p>{t("game:rivalInfo.nadaEspecial")}</p>
						) : (
							<ul>
								{states.map((state) => (
									<li key={state.key}>
										<span className={`${styles.icon} ${state.tone}`} aria-hidden="true">{state.icon}</span>
										<p>
											<strong>{state.name}</strong>
											{state.hint}
										</p>
									</li>
								))}
							</ul>
						)}
					</section>

					{!player.is_dead && (
						<section>
							<h3>{t("game:rivalInfo.pasivas", { n: perks.length, max: MAX_PERKS })}</h3>
							{perks.length === 0 ? (
								<p>{t("game:rivalInfo.sinPasivas")}</p>
							) : (
								<ul>
									{perks.map((perk) => (
										<li key={perk.id}>
											<span className={styles.icon}>
												<img src={perk.image} alt="" />
											</span>
											<p>
												<strong>{perk.name}</strong>
												{EFFECTS[perk.id]?.(player) ?? perk.title}
											</p>
											{onRemove && (
												<button
													type="button"
													className={styles.remove}
													aria-label={t("game:rivalInfo.quitarPasiva", { name: perk.name })}
													onClick={() => onRemove(perk.id)}
												>
													{t("game:rivalInfo.quitar")}
												</button>
											)}
										</li>
									))}
								</ul>
							)}
						</section>
					)}
				</div>
			</div>
		</MatchDialog>
	);
}

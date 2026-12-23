// src/components/game/player/PlayerStats.tsx
// Tu ficha: quién eres, cómo vas y qué llevas puesto.
// Accesibilidad comprobada: SI

import { useMemo, useState } from "react";
import type { CardInstance, MyData } from "../../../types/live-game";
import { usePlayerStats } from "../../../hooks/game/players/usePlayerStats.ts";
import type { PerkSlot as Perk } from "../../../hooks/game/players/useDisplayPerks.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { Character, type Mood } from "../character/Character.tsx";
import { assignLooks } from "../character/look.ts";
import { ROLE_INK } from "../lab/GameLabContext.ts";
import { CardInfoModal } from "../overlays/CardInfoModal.tsx";
import { StressTeeth } from "../ui/StressTeeth.tsx";
import { PerkSlot } from "./PerkSlot.tsx";
import styles from "./PlayerStats.module.css";

export function PlayerStats({ me }: { me: MyData }) {
	const { roleConfig, displayPerks, myRange } = usePlayerStats(me);
	const [infoCard, setInfoCard] = useState<CardInstance | null>(null);
	const { isDiscardMode, cardsToDiscard } = useGameUIStore();

	// La misma cara con la que te ven los demás
	const ids = useGameStore((state) =>
		[me.id, ...(state.gameData?.game.opponents.map((o) => o.id) ?? [])].join(","),
	);
	const look = useMemo(() => assignLooks(ids.split(","))[String(me.id)], [ids, me.id]);

	const perks = displayPerks.filter((perk) => !perk.isEmpty);
	const cards = me.cards.length - (isDiscardMode ? cardsToDiscard.length : 0);
	const isOver = cards > me.max_hand_size;

	let mood: Mood = "calm";
	if (me.is_dead) mood = "fired";
	else if (me.stress >= me.max_stress - 1) mood = "tense";

	const states = [
		me.is_dead && { label: "Despedido", hint: "Estás eliminado de la partida." },
		me.conditions.is_blocked && { label: "Bloqueado", hint: "No puedes jugar tu próximo turno." },
		me.conditions.skip_next_turn && { label: "Penalizado", hint: "Perderás tu próximo turno por inactividad." },
		me.conditions.acting_boss && { label: "Interino", hint: "Eres el Jefe interino hasta que vuelva el titular.", good: true },
	].filter((state) => !!state);

	const showInfo = (perk: Perk) =>
		setInfoCard({
			id: perk.id,
			card_id: 0,
			type: "perk",
			target: "none",
			base_name: "Pasiva",
			name: perk.name ?? perk.title,
			description: perk.title,
			lore: perk.lore ?? "",
			icons: [],
			category: "normal",
		});

	return (
		<section
			aria-label="Estadísticas de tu personaje"
			data-lab-player={me.id}
			className={`${styles.sheet} ${me.is_dead ? styles.dead : ""}`}
		>
			{states.length > 0 && (
				<ul className={styles.states} aria-label="Tus estados">
					{states.map((state) => (
						<li key={state.label} className={state.good ? styles.good : ""} title={state.hint}>
							{state.label}
							<span className="sr-only">. {state.hint}</span>
						</li>
					))}
				</ul>
			)}

			<div className={styles.head}>
				<Character look={look} mood={mood} headOnly className={styles.face} />
				<div className={styles.who}>
					<h3 className={styles.name}>{me.name}</h3>
					<p className={styles.role} style={{ color: ROLE_INK[me.role] }}>
						<span className="sr-only">Rol: </span>
						{roleConfig.label}
					</p>
				</div>
			</div>

			<div className={styles.row}>
				<StressTeeth stress={me.stress} max={me.max_stress} />
				<b>
					<span className="sr-only">Estrés: </span>
					{me.stress}/{me.max_stress}
				</b>
			</div>

			<div className={styles.row}>
				<span>Alcance</span>
				<b>{myRange}</b>
			</div>

			<div className={styles.row} role="status">
				<span>Cartas</span>
				<b className={isOver ? styles.over : ""}>
					{cards}/{me.max_hand_size}
					{isOver && <span className="sr-only">. Te sobran cartas.</span>}
				</b>
			</div>

			<div className={styles.row}>
				<span className={styles.perkLabel}>Pasivas</span>
				{perks.length === 0 ? (
					<span>
						<span className="sr-only">Ninguna</span>
					</span>
				) : (
					<ul className={styles.perks} aria-label="Tus pasivas equipadas">
						{perks.map((perk) => (
							<li key={perk.id}>
								<PerkSlot perk={perk} isUnderSabotage={me.conditions.must_discard} onInfo={showInfo} />
							</li>
						))}
					</ul>
				)}
			</div>

			{infoCard && <CardInfoModal card={infoCard} onClose={() => setInfoCard(null)} />}
		</section>
	);
}

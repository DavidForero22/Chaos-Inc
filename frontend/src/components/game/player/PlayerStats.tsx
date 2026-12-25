// src/components/game/player/PlayerStats.tsx
// Tu ficha: quién eres, cómo vas y qué llevas puesto.
// Accesibilidad comprobada: SI

import { useState } from "react";
import { IoIosLock } from "react-icons/io";
import type { CardInstance, MyData } from "../../../types/live-game";
import { usePlayerStats } from "../../../hooks/game/players/usePlayerStats.ts";
import type { PerkSlot as Perk } from "../../../hooks/game/players/useDisplayPerks.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { Character } from "../../character/Character.tsx";
import type { Mood } from "../../character/pieces.ts";
import { ROLE_INK } from "../lab/GameLabContext.ts";
import { CardInfoModal } from "../overlays/CardInfoModal.tsx";
import { StateNote } from "../ui/StateNote.tsx";
import { EnergyBar } from "../ui/EnergyBar.tsx";
import { PerkSlot } from "./PerkSlot.tsx";
import styles from "./PlayerStats.module.css";

export function PlayerStats({ me }: { me: MyData }) {
	const { roleConfig, displayPerks, myRange } = usePlayerStats(me);
	const [infoCard, setInfoCard] = useState<CardInstance | null>(null);
	const { isDiscardMode, cardsToDiscard } = useGameUIStore();

	const perks = displayPerks.filter((perk) => !perk.isEmpty);
	const cards = me.cards.length - (isDiscardMode ? cardsToDiscard.length : 0);
	const isOver = cards > me.max_hand_size;

	// Si no te pasa nada, el gesto que hayas elegido
	let mood: Mood | undefined;
	if (me.is_dead) mood = "despedido";
	else if (me.stress >= me.max_stress - 1) mood = "agobiado";

	const states = [
		me.is_dead && { label: "Despedido", hint: "Estás eliminado de la partida." },
		me.conditions.is_blocked && {
			label: "Bloqueado",
			hint: "Te han puesto laxante en el café. Al empezar tu turno eliges entre cuatro puertas: si es el baño, juegas; si no, pierdes el turno.",
			icon: <IoIosLock aria-hidden="true" />,
		},
		me.conditions.skip_next_turn && { label: "Penalizado", hint: "Perderás tu próximo turno por inactividad." },
		me.conditions.acting_boss && {
			label: "En funciones",
			hint: "El Jefe se ha desconectado y ocupas su puesto hasta que vuelva.",
			good: true,
		},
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
						<li key={state.label}>
							<StateNote
								title={state.label}
								hint={state.hint}
								className={`${styles.state} ${state.icon ? styles.icon : ""} ${state.good ? styles.good : ""}`}
							>
								{state.icon ?? state.label}
							</StateNote>
						</li>
					))}
				</ul>
			)}

			<div className={styles.head}>
				<Character look={me.look} mood={mood} className={styles.face} />
				<div className={styles.who}>
					<h2 className={styles.name}>{me.name}</h2>
					<p className={styles.role} style={{ color: ROLE_INK[me.role] }}>
						<span className="sr-only">Rol: </span>
						{roleConfig.label}
					</p>
				</div>
			</div>

			<div className={styles.row}>
				<EnergyBar stress={me.stress} max={me.max_stress} />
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

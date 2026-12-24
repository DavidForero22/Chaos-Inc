// src/components/game/overlays/debug/DebugPanel.tsx
// Panel de pruebas: ocupa un lateral y la mesa se encoge a su lado, para ver cada cambio.

import { useState, type Ref } from "react";
import { Character } from "../../../character/Character";
import { ROLE_LABELS } from "../../../../data/game/roles";
import { allPlayers, givenKey, type Outcome, type useDebug } from "../../../../hooks/game/utils/useDebug";
import type { GameData } from "../../../../types/live-game";
import { getSituations } from "./situations";
import styles from "./DebugPanel.module.css";

const TABS = [
	{ id: "players", label: "Jugadores" },
	{ id: "situations", label: "Situaciones" },
	{ id: "finish", label: "Terminar" },
] as const;

const OUTCOMES: { id: Outcome; label: string }[] = [
	{ id: "boss", label: "Gana el Jefe" },
	{ id: "intern", label: "Gana la Becaria" },
	{ id: "union", label: "Gana el Sindicato" },
	{ id: "cancelled", label: "Cancelar la partida" },
];

const plain = (text: string) =>
	text
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "");

interface DebugPanelProps {
	data: GameData;
	debug: ReturnType<typeof useDebug>;
	open: boolean;
	onClose: () => void;
	closeRef: Ref<HTMLButtonElement>;
}

export function DebugPanel({ data, debug, open, onClose, closeRef }: DebugPanelProps) {
	const { catalog, catalogFailed, loadCatalog, given, notice, isBusy, canUndo, apply, undo, finish } = debug;
	const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("players");
	const [playerId, setPlayerId] = useState(data.me.id);
	const [search, setSearch] = useState("");
	const [asking, setAsking] = useState<Outcome | null>(null);

	const players = allPlayers(data);
	const player = players.find((p) => p.id === playerId) ?? data.me;
	const isMe = player.id === data.me.id;
	const name = isMe ? "Tú" : player.name;
	const energy = player.is_dead ? 0 : Math.max(0, player.max_stress - player.stress);

	const setEnergy = (value: number) => {
		if (value === energy) return;
		apply(`${name}: energía ${player.is_dead ? "fuera" : energy} → ${value}`, [
			{ player_id: player.id, set_stress: player.max_stress - value, ...(player.is_dead && { set_is_dead: false }) },
		]);
	};

	const cards = (catalog ?? []).filter((c) => plain(c.base_name).includes(plain(search.trim())));
	const giveCard = (card: (typeof cards)[number]) =>
		apply(`${card.base_name} para ${isMe ? "ti" : player.name}`, [{ player_id: player.id, add_cards: [card.id] }]);

	const handleFinish = async (outcome: Outcome) => {
		if (await finish(outcome)) setAsking(null);
	};

	return (
		<aside
			id="panel-pruebas"
			className={`${styles.panel} ${open ? styles.open : ""}`}
			aria-label="Panel de pruebas"
			inert={!open}
			data-archivo
			onKeyDown={(e) => {
				if (e.key !== "Escape") return;
				// Que no cierre también la ventana que haya abierta en la mesa
				e.stopPropagation();
				onClose();
			}}
		>
			<header className={styles.head}>
				<h2>Pruebas</h2>
				<button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Cerrar el panel de pruebas">
					<span aria-hidden="true">×</span>
				</button>
			</header>

			<div className={styles.tabs} role="group" aria-label="Apartados">
				{TABS.map(({ id, label }) => (
					<button
						key={id}
						type="button"
						aria-pressed={tab === id}
						onClick={() => {
							setTab(id);
							setAsking(null);
						}}
					>
						{label}
					</button>
				))}
			</div>

			<div className={styles.body}>
				{tab === "players" && (
					<>
						<div className={styles.people} role="group" aria-label="Jugador que cambias">
							{players.map((p) => (
								<button
									key={p.id}
									type="button"
									aria-pressed={p.id === player.id}
									className={p.is_dead ? styles.dead : ""}
									onClick={() => setPlayerId(p.id)}
								>
									<Character look={p.look} mood={p.is_dead ? "despedido" : undefined} />
									<span>{p.id === data.me.id ? "Tú" : p.name}</span>
								</button>
							))}
						</div>

						<section>
							<h3 className={styles.label}>
								Energía
								{player.role !== "hidden" && <small>{ROLE_LABELS[player.role]}</small>}
							</h3>
							<div className={styles.energy} role="group" aria-label={`Energía de ${name}`}>
								{Array.from({ length: player.max_stress }, (_, i) => i + 1).map((value) => (
									<button
										key={value}
										type="button"
										className={value <= energy ? (energy === 1 ? styles.low : styles.full) : ""}
										aria-pressed={value === energy}
										onClick={() => setEnergy(value)}
									>
										{value}
									</button>
								))}
								<button
									type="button"
									className={styles.out}
									aria-pressed={player.is_dead}
									onClick={() =>
										apply(player.is_dead ? `${name}: de vuelta en la partida` : `${name}: fuera de la partida`, [
											{ player_id: player.id, set_is_dead: !player.is_dead },
										])
									}
								>
									Fuera
								</button>
							</div>
						</section>

						<section>
							<h3 className={styles.label}>
								Dar cartas {isMe ? "a ti" : `a ${player.name}`}
								<small>{"cards" in player ? (player as GameData["me"]).cards.length : (player as GameData["game"]["opponents"][number]).cards_count} en la mano</small>
							</h3>
							<input
								type="search"
								className={styles.search}
								placeholder="Buscar carta"
								aria-label="Buscar carta"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter" && search.trim() && cards[0]) giveCard(cards[0]);
								}}
							/>
							{catalogFailed ? (
								<p className={styles.empty} role="alert">
									No se han podido cargar las cartas.{" "}
									<button type="button" onClick={loadCatalog}>
										Reintentar
									</button>
								</p>
							) : !catalog ? (
								<p className={styles.empty} role="status">
									Cargando cartas…
								</p>
							) : cards.length === 0 ? (
								<p className={styles.empty}>Ninguna carta se llama así.</p>
							) : (
								<ul className={styles.cards}>
									{cards.map((card) => {
										const times = given[givenKey(player.id, card.id)] ?? 0;
										return (
											<li key={card.id}>
												<button type="button" data-type={card.type} title={card.description} onClick={() => giveCard(card)}>
													{card.image_path && <img src={`/cards/${card.image_path}`} alt="" loading="lazy" />}
													<span>{card.base_name}</span>
													{times > 0 && (
														<em>
															<span className="sr-only">Dadas: </span>
															{times}
														</em>
													)}
												</button>
											</li>
										);
									})}
								</ul>
							)}
						</section>
					</>
				)}

				{tab === "situations" &&
					getSituations(data, catalog ?? []).map(({ name: title, detail, changes }) => (
						<button
							key={title}
							type="button"
							className={styles.option}
							disabled={!changes.length}
							onClick={() => apply(`Situación: ${title}`, changes)}
						>
							<b>{title}</b>
							<small>{detail}</small>
						</button>
					))}

				{tab === "finish" &&
					(asking ? (
						<div className={styles.ask} role="alertdialog" aria-labelledby="debug-ask" aria-describedby="debug-ask-text">
							<h3 id="debug-ask">¿{OUTCOMES.find((o) => o.id === asking)?.label}?</h3>
							<p id="debug-ask-text">
								{asking === "cancelled"
									? "La partida se cierra para toda la sala y no gana nadie."
									: "La partida se cierra para toda la sala y cuenta como una de verdad: historial, estadísticas y experiencia."}
							</p>
							<button type="button" className={styles.confirm} disabled={isBusy} onClick={() => handleFinish(asking)}>
								{OUTCOMES.find((o) => o.id === asking)?.label}
							</button>
							<button type="button" autoFocus onClick={() => setAsking(null)}>
								Seguir jugando
							</button>
						</div>
					) : (
						OUTCOMES.map(({ id, label }) => (
							<button key={id} type="button" className={`${styles.option} ${id === "cancelled" ? styles.danger : ""}`} onClick={() => setAsking(id)}>
								<b>{label}</b>
							</button>
						))
					))}
			</div>

			{notice && (
				<footer className={styles.notice}>
					<p role="status">{notice}</p>
					<button type="button" onClick={undo} disabled={!canUndo}>
						Deshacer
					</button>
				</footer>
			)}
		</aside>
	);
}

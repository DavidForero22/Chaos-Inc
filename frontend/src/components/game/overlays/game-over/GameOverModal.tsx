// src/components/game/overlays/game-over/GameOverModal.tsx
// Portada de cierre: la noticia a un lado y tu resultado al otro.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaRegFlag, FaRegNewspaper } from "react-icons/fa";
import styles from "./GameOverModal.module.css";
import { RESULT_CONFIG } from "../../../../data/game/gameResults.ts";
import { ACHIEVEMENTS } from "../../../../data/app/achievements.ts";
import { ROLE_CONFIG } from "../../../../data/game/roles.ts";
import { useDialogFocus } from "../../../../hooks/ui/useDialogFocus.ts";
import { useGameUIStore } from "../../../../store/game/useGameUIStore.ts";
import { useGameStore } from "../../../../store/game/useGameStore.ts";
import { useRoomStore } from "../../../../store/room/useRoomStore.ts";
import { playSound } from "../../../../utils/sounds.ts";
import type { GameData, MyData, Opponent } from "../../../../types/live-game.ts";
import { Character } from "../../../character/Character.tsx";
import ReportPlayerDialog from "../../../report/ReportPlayerDialog";
import { XpSummaryCard } from "./XPSummaryCard.tsx";

type Player = MyData | (Opponent & { user_id?: number | null; is_guest?: boolean });

interface GameOverModalProps {
	me: MyData;
	game: GameData["game"];
	/** Sale de la partida hacia la ruta indicada */
	onLeave: (destination: string) => void;
}

const WINNER_LABEL = {
	boss: "la empresa",
	union: "el Sindicato",
	intern: "la Becaria",
} as const;

/** El jefe interino cuenta como Jefe, tenga el rol que tenga */
const sideOf = (p: Player) => (p.conditions?.acting_boss ? "boss" : p.role);

const roleName = (role: Player["role"]) =>
	role === "hidden" ? "Sin revelar" : ROLE_CONFIG[role].label;

function fate(p: Player, myName: string, isMe: boolean): string {
	if (p.is_dead) {
		if (!p.killer_name) return "Eliminado";
		return !isMe && p.killer_name === myName ? "Cae ante ti" : `Cae ante ${p.killer_name}`;
	}
	if (!p.is_online && !isMe) return "Se fue";
	return p.conditions?.acting_boss ? "Heredó la jefatura" : "Sigue en pie";
}

function duration(seconds: number): string {
	return seconds < 60 ? `${seconds} s` : `${Math.round(seconds / 60)} min`;
}

export function GameOverModal({ me, game, onLeave }: GameOverModalProps) {
	const paperRef = useRef<HTMLDivElement>(null);
	const [reading, setReading] = useState(false);
	const [reporting, setReporting] = useState<{ id: number; name: string } | null>(null);
	const xpSummary = useGameStore((s) => s.xpSummary);
	const roomId = useRoomStore((s) => s.roomId);
	const matchAchievements = useGameUIStore((s) => s.matchAchievements);

	// Con la denuncia abierta, el foco lo lleva ella
	useDialogFocus(paperRef, !reporting);

	// Un ganador desconocido se trata como partida anulada
	const winner = game.winner_role;
	const result = winner && winner !== "canceled" && RESULT_CONFIG[winner] ? winner : "canceled";
	const config = RESULT_CONFIG[result];

	const hasWon = (p: Player) => config.winners.includes(sideOf(p));
	const iWon = hasWon(me);
	// La partida anulada no suena: ni ganas ni pierdes
	const sound = result === "canceled" ? null : iWon ? "won" : "lost";
	useEffect(() => {
		if (sound) void playSound(sound);
	}, [sound]);

	const verdict = result === "canceled" ? "Anulada" : iWon ? "Has ganado" : "Has perdido";
	const tone = result === "canceled" ? styles.void : iWon ? styles.won : styles.lost;
	const reason =
		result === "canceled"
			? "Se fueron demasiados jugadores. No gana ni pierde nadie, y no se reparte experiencia."
			: `${me.conditions?.acting_boss ? "Acabaste de" : "Tu rol era"} ${roleName(sideOf(me))} y ha ganado ${WINNER_LABEL[result]}.`;

	// Primero el bando ganador, y tú el primero de tu bando
	const players: Player[] = [me, ...(game.opponents as Player[])].sort(
		(a, b) => Number(hasWon(b)) - Number(hasWon(a)),
	);

	const achievements = matchAchievements.flatMap(
		(id) => ACHIEVEMENTS.find((a) => a.id === id) ?? [],
	);

	const facts = [
		["Rondas", String(game.round_number)],
		...(game.duration_seconds != null ? [["Duración", duration(game.duration_seconds)]] : []),
		["Eliminados", `${players.filter((p) => p.is_dead).length} de ${players.length}`],
	];

	return createPortal(
		<div className={styles.overlay} data-archivo>
			<div
				ref={paperRef}
				className={styles.paper}
				role="dialog"
				aria-modal="true"
				aria-labelledby="gameover-headline"
				aria-describedby="gameover-verdict"
				tabIndex={-1}
			>
				<header className={styles.masthead}>
					<p className={styles.name}>La Agencia Preguntas</p>
					<p className={styles.edition}>Edición de cierre</p>
				</header>

				<div className={styles.page}>
					{/* La noticia */}
					<div className={styles.news}>
						<h2 id="gameover-headline" className={styles.headline}>
							{config.headline}
						</h2>
						<img src={config.image} alt="" className={styles.photo} />
						<div className={styles.story}>
							<p className={styles.caption}>{config.subtitle}</p>
							<p
								id="gameover-article"
								className={`${styles.article} ${reading ? "" : styles.teaser}`}
							>
								{config.description}
							</p>
							<button
								type="button"
								className={styles.readBtn}
								aria-expanded={reading}
								aria-controls="gameover-article"
								onClick={() => setReading((r) => !r)}
							>
								<FaRegNewspaper aria-hidden="true" />
								{reading ? "Plegar la noticia" : "Leer la noticia completa"}
							</button>
						</div>
						<dl className={styles.facts}>
							{facts.map(([label, value]) => (
								<div key={label}>
									<dt>{label}</dt>
									<dd>{value}</dd>
								</div>
							))}
						</dl>
						{achievements.length > 0 && (
							<ul className={styles.achievements} aria-label="Logros nuevos">
								{achievements.map((a) => (
									<li key={a.id}>
										<img src={a.image} alt="" />
										<div>
											<strong>Logro nuevo: {a.title}</strong>
											<p>{a.technicalDescription}</p>
										</div>
									</li>
								))}
							</ul>
						)}
					</div>

					{/* Tu resultado */}
					<div className={styles.mine}>
						<div className={styles.verdict}>
							<strong className={`${styles.stamp} ${tone}`}>{verdict}</strong>
							<p id="gameover-verdict">
								<span className="sr-only">{verdict}. </span>
								{reason}
							</p>
						</div>

						{result !== "canceled" && (
							<div className={styles.xp}>
								<XpSummaryCard summary={xpSummary} hasWon={iWon} />
							</div>
						)}

						<section className={styles.staff} aria-labelledby="gameover-staff">
							<h3 id="gameover-staff" className={styles.subtitle}>
								Quién era quién
							</h3>
							<ul>
								{players.map((p) => {
									const isMe = p === me;
									// Solo se puede denunciar a quien tiene cuenta (los invitados no dejan rastro)
									const account = "user_id" in p && !p.is_guest ? p.user_id : null;
									return (
										<li key={p.id} className={isMe ? styles.me : undefined}>
											<Character look={p.look} mood={p.is_dead ? "despedido" : undefined} className={styles.face} />
											<strong className={styles.player} title={p.name}>
												{isMe ? "Tú" : p.name}
											</strong>
											<span className={`${styles.role} ${styles[p.role]}`}>
												{roleName(p.role)}
											</span>
											<span className={styles.fate}>{fate(p, me.name, isMe)}</span>
											{!isMe && account ? (
												<button
													type="button"
													className={styles.report}
													aria-label={`Denunciar a ${p.name}`}
													title={`Denunciar a ${p.name}`}
													onClick={() => setReporting({ id: Number(account), name: p.name })}
												>
													<FaRegFlag aria-hidden="true" />
												</button>
											) : (
												<span />
											)}
										</li>
									);
								})}
							</ul>
						</section>
					</div>
				</div>

				<div className={styles.actions}>
					<button type="button" className="ar-btn" onClick={() => onLeave("/rooms")}>
						Buscar otra partida
					</button>
					<button type="button" className="ar-btn ar-btn--sec" onClick={() => onLeave("/")}>
						Ir al inicio
					</button>
				</div>
			</div>

			{reporting && (
				<ReportPlayerDialog
					reportedName={reporting.name}
					reportedUserId={reporting.id}
					roomId={roomId}
					onClose={() => setReporting(null)}
				/>
			)}
		</div>,
		document.body,
	);
}

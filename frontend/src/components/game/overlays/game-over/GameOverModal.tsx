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
import { useAchievementNotificationStore } from "../../../../store/ui/useAchievementNotificationStore.ts";
import { useRoomStore } from "../../../../store/room/useRoomStore.ts";
import { playSound } from "../../../../utils/sounds.ts";
import type { GameData, MyData, Opponent } from "../../../../types/live-game.ts";
import { Character } from "../../../character/Character.tsx";
import ReportPlayerDialog from "../../../report/ReportPlayerDialog";
import { MatchIntro } from "./MatchIntro.tsx";
import { XpSummaryCard } from "./XPSummaryCard.tsx";
import { t } from "../../../../i18n/index.ts";

type Player = MyData | (Opponent & { user_id?: number | null; is_guest?: boolean });

interface GameOverModalProps {
	me: MyData;
	game: GameData["game"];
	/** Sale de la partida hacia la ruta indicada */
	onLeave: (destination: string) => void;
}

const WINNER_LABEL = {
	get boss() { return t("game:gameOverModal.boss"); },
	get union() { return t("game:gameOverModal.union"); },
	get intern() { return t("game:gameOverModal.intern"); },
} as const;

/** El jefe interino cuenta como Jefe, tenga el rol que tenga */
const sideOf = (p: Player) => (p.conditions?.acting_boss ? "boss" : p.role);

const roleName = (role: Player["role"]) =>
	role === "hidden" ? t("game:gameOverModal.sinRevelar") : ROLE_CONFIG[role].label;

function duration(seconds: number): string {
	return seconds < 60 ? `${seconds} s` : t("game:gameOverModal.min", { seconds: Math.round(seconds / 60) });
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

	// Primero el resultado y la nómina, a solas; luego entra el periódico, y al final cada cosa está en su sitio
	const [stage, setStage] = useState<"intro" | "landing" | "done">(() =>
		sound && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "intro" : "done",
	);
	const [hadIntro] = useState(stage === "intro");
	const isIntro = stage !== "done";

	// Los avisos de logro esperan a que acabe, para no tapar el resultado
	useEffect(() => {
		if (!isIntro) return;
		const { hold, release } = useAchievementNotificationStore.getState();
		hold();
		return release;
	}, [isIntro]);

	const verdict = result === "canceled" ? t("game:gameOverModal.anulada") : iWon ? t("game:gameOverModal.hasGanado") : t("game:gameOverModal.hasPerdido");
	const tone = result === "canceled" ? styles.void : iWon ? styles.won : styles.lost;
	const reason =
		result === "canceled"
			? t("game:gameOverModal.seFueronDemasiadosJugadoresNo")
			: t(me.conditions?.acting_boss ? "game:gameOverModal.acabasteDe" : "game:gameOverModal.tuRolEra", {
					role: roleName(sideOf(me)),
					winner: WINNER_LABEL[result],
				});

	// Primero el bando ganador, y tú el primero de tu bando
	const players: Player[] = [me, ...(game.opponents as Player[])].sort(
		(a, b) => Number(hasWon(b)) - Number(hasWon(a)),
	);

	const achievements = matchAchievements.flatMap(
		(id) => ACHIEVEMENTS.find((a) => a.id === id) ?? [],
	);

	const facts = [
		[t("game:gameOverModal.rondas"), String(game.round_number)],
		...(game.duration_seconds != null ? [[t("game:gameOverModal.duracion"), duration(game.duration_seconds)]] : []),
		[t("game:gameOverModal.eliminados"), t("game:gameOverModal.xDeY", { dead: players.filter((p) => p.is_dead).length, total: players.length })],
	];

	return createPortal(
		<div className={styles.overlay} data-archivo>
			<div
				ref={paperRef}
				className={`${styles.paper} ${stage === "intro" ? styles.unseen : hadIntro ? styles.arrives : ""}`}
				role="dialog"
				aria-modal="true"
				aria-labelledby="gameover-headline"
				aria-describedby="gameover-verdict"
				tabIndex={-1}
			>
				<header className={styles.masthead}>
					<p className={styles.name}>{t("game:gameOverModal.laAgenciaPreguntas")}</p>
					<p className={styles.edition}>{t("game:gameOverModal.edicionDeCierre")}</p>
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
								{reading ? t("game:gameOverModal.plegarLaNoticia") : t("game:gameOverModal.leerLaNoticiaCompleta")}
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
							<ul className={styles.achievements} aria-label={t("game:gameOverModal.logrosNuevos")}>
								{achievements.map((a) => (
									<li key={a.id}>
										<img src={a.image} alt="" />
										<div>
											<strong>{t("game:gameOverModal.logroNuevo", { title: a.title })}</strong>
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
							<strong className={`${styles.stamp} ${tone} ${hadIntro ? styles.landed : ""} ${isIntro ? styles.awaited : ""}`} data-stamp>{verdict}</strong>
							<p id="gameover-verdict">
								<span className="sr-only">{verdict}. </span>
								{reason}
							</p>
						</div>

						{result !== "canceled" && (
							<div className={`${styles.xp} ${isIntro ? styles.awaited : ""}`}>
								{game.is_solo ? (
									<p className={styles.xpNote}>{t("game:gameOverModal.contraBotsNoHayExperiencia")}</p>
								) : (
									<XpSummaryCard summary={xpSummary} hasWon={iWon} look={me.look} />
								)}
							</div>
						)}

						<section className={styles.staff} aria-labelledby="gameover-staff">
							<h3 id="gameover-staff" className={styles.subtitle}>{t("game:gameOverModal.quienEraQuien")}</h3>
							<ul>
								{players.map((p) => {
									const isMe = p === me;
									// Solo se puede denunciar a quien tiene cuenta (los invitados no dejan rastro)
									const account = "user_id" in p && !p.is_guest ? p.user_id : null;
									return (
										<li key={p.id} className={isMe ? styles.me : undefined}>
											<Character look={p.look} mood={p.is_dead ? "despedido" : undefined} className={styles.face} />
											<strong className={styles.player} title={p.name}>
												{isMe ? t("game:gameOverModal.tu") : p.name}
											</strong>
											<span className={`${styles.role} ${styles[p.role]}`}>
												{roleName(p.role)}
											</span>
											{!isMe && account ? (
												<button
													type="button"
													className={styles.report}
													aria-label={t("game:gameOverModal.denunciarA", { name: p.name })}
													title={t("game:gameOverModal.denunciarA", { name: p.name })}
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
					<button type="button" className="ar-btn ar-btn--sec" onClick={() => onLeave("/")}>{t("game:gameOverModal.irAlInicio")}</button>
					<button type="button" className="ar-btn" onClick={() => onLeave(game.is_solo ? "/rooms?bots" : "/rooms")}>
						{t(game.is_solo ? "game:gameOverModal.otraContraBots" : "game:gameOverModal.buscarOtraPartida")}
					</button>
				</div>
			</div>

			{isIntro && (
				<MatchIntro
					verdict={verdict}
					reason={reason}
					hasWon={iWon}
					look={me.look}
					paperRef={paperRef}
					onPaper={() => setStage("landing")}
					onEnd={() => setStage("done")}
				/>
			)}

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

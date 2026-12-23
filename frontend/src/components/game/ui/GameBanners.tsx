// src/components/game/ui/GameBanners.tsx
// Accesibilidad comprobada: SI

import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useAuth } from "../../../hooks/auth/useAuth.ts";
import styles from "./GameBanners.module.css";

interface GameBannersProps {
	showBossWaiting: boolean;
	showActingBossWaiting: boolean;
	showEndingWaiting: boolean;
	showInheritanceBanner: boolean;
	playerPendingSabotage?: string | null;
}

type Tone = "notice" | "alert" | "critical";

interface Notice {
	show: boolean;
	text: string;
	tone: Tone;
}

export function GameBanners({
	showBossWaiting,
	showActingBossWaiting,
	showEndingWaiting,
	showInheritanceBanner,
	playerPendingSabotage,
}: GameBannersProps) {
	const gameData = useGameStore((state) => state.gameData);
	const { id: myId } = useAuth();

	if (!gameData) return null;
	const { game, me } = gameData;

	const getName = (id: string | null | undefined) => {
		if (!id) return "Alguien";
		if (String(id) === String(myId)) return me.name;
		const opponent = game.opponents.find((o) => String(o.id) === String(id));
		return opponent ? opponent.name : `Jugador ${id}`;
	};

	const isSomeoneElseDefendingSingle = !!(
		game.pending_single_attack_target &&
		String(game.pending_single_attack_target) !== String(myId)
	);

	const isSomeoneElseDefendingMulti =
		game.pending_multi_attack_targets.length > 0 &&
		!game.pending_multi_attack_targets.some(
			(id) => String(id) === String(myId),
		);

	const isSomeoneElseInLuckChallenge = !!(
		game.player_in_luck_challenge &&
		String(game.player_in_luck_challenge) !== String(myId)
	);

	const isSomeoneElsePendingSabotage = !!(
		playerPendingSabotage && String(playerPendingSabotage) !== String(myId)
	);

	// De más a menos urgente: se enseña el primero y se cuentan los demás
	const notices: Notice[] = [
		{
			show: showEndingWaiting,
			text: "La partida se cancelará por abandono en 10 segundos",
			tone: "critical",
		},
		{
			show: showBossWaiting,
			text: "El Jefe se ha desconectado. Esperando sucesión",
			tone: "critical",
		},
		{
			show: showActingBossWaiting,
			text: "El Jefe en funciones no responde. Esperando reconexión",
			tone: "critical",
		},
		{
			show: showInheritanceBanner,
			text: "Alguien ha heredado el cargo de Jefe en secreto",
			tone: "critical",
		},
		{
			show: isSomeoneElseDefendingMulti,
			text: "Ataque masivo en curso en la oficina",
			tone: "alert",
		},
		{
			show: isSomeoneElseDefendingSingle,
			text: `${getName(game.pending_single_attack_target)} está decidiendo si asumir el ataque`,
			tone: "notice",
		},
		{
			show: isSomeoneElsePendingSabotage,
			text: `${getName(playerPendingSabotage)} tiene que descartar una carta`,
			tone: "notice",
		},
		{
			show: isSomeoneElseInLuckChallenge,
			text: `${getName(game.player_in_luck_challenge)} intenta encontrar el baño`,
			tone: "notice",
		},
	];
	const active = notices.filter((notice) => notice.show);
	const [first] = active;
	const others = active.length - 1;

	return (
		<section
			aria-label="Anuncios de la partida"
			className={styles.bannersContainer}
			data-archivo
		>
			{first && (
				<div
					key={first.text}
					role={first.tone === "notice" ? "status" : "alert"}
					className={`${styles.notice} ${styles[first.tone]}`}
				>
					<p>{first.text}</p>
					{others > 0 && (
						<span className={styles.more}>
							+{others}
							<span className={styles.word}>
								{" "}
								{others === 1 ? "aviso" : "avisos"}
							</span>
						</span>
					)}
				</div>
			)}
		</section>
	);
}

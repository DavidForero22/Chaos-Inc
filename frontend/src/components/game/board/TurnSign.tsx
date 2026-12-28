// src/components/game/board/TurnSign.tsx
// La hoja del centro de la mesa. Reúne en un solo sitio lo que antes salía repartido:
// de quién es el turno, el reloj, lo que tienes que hacer y los avisos de la partida.
// Accesibilidad comprobada: SI

import { useAuth } from "../../../hooks/auth/useAuth.ts";
import { useGameActions } from "../../../store/game/useGameActions.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { useTimerStore } from "../../../store/game/useTimerStore.ts";
import { formatClock } from "../lab/GameLabContext.ts";
import styles from "./TurnSign.module.css";
import { t } from "../../../i18n/index.ts";

interface TurnSignProps {
	showBossWaiting: boolean;
	showActingBossWaiting: boolean;
	showEndingWaiting: boolean;
	showInheritanceBanner: boolean;
	turnTimeLeft: number | null;
	isTurnPaused: boolean;
}

interface Message {
	title: string;
	detail?: string;
	tone?: "mine" | "urgent";
	/** Segundos para responder, si no manda el reloj del turno */
	seconds?: number | null;
}

const active = (list: (Message | false)[]) => list.filter((m): m is Message => m !== false);

export function TurnSign({
	showBossWaiting,
	showActingBossWaiting,
	showEndingWaiting,
	showInheritanceBanner,
	turnTimeLeft,
	isTurnPaused,
}: TurnSignProps) {
	const { id: myId } = useAuth();
	const gameData = useGameStore((state) => state.gameData);
	const setBotPace = useGameActions((state) => state.setBotPace);
	const singleAttack = useTimerStore((state) => state.singleAttackSecondsLeft);
	const multiAttack = useTimerStore((state) => state.multiAttackSecondsLeft);
	const sabotage = useTimerStore((state) => state.sabotageSecondsLeft);
	const { selectedCardId, isDiscardMode, isInfoMode, isSacrificeMode, sacrificeCardId, isHandOpen } = useGameUIStore();

	if (!gameData) return null;
	const { me, game } = gameData;

	const isMe = (id: string | null | undefined) => !!id && String(id) === String(myId);
	const nameOf = (id: string | null | undefined) =>
		game.opponents.find((o) => String(o.id) === String(id))?.name ?? t("game:turnSign.alguien");

	const isMyTurn = isMe(game.current_turn);
	const selected = me.cards.find((c) => c.id === selectedCardId);
	const canDodge = me.cards.some((c) => c.card_id === 3);
	const spare = me.cards.length - me.max_hand_size;

	// Lo que te toca resolver a ti
	const mine = active([
		me.combat_state.is_defending_single && {
			title: isMyTurn ? t("game:turnSign.teEstanAtacando") : t("game:turnSign.teAtaca", { current_turn: nameOf(game.current_turn) }),
			detail: canDodge ? t("game:turnSign.usaEvasionOAsumeElDano") : t("game:turnSign.noTienesConQueEsquivarlo"),
			tone: "urgent",
			seconds: singleAttack,
		},
		me.combat_state.is_defending_multi && {
			title: t("game:turnSign.ataqueMasivo"),
			detail: canDodge ? t("game:turnSign.usaEvasionOAsumeElDano") : t("game:turnSign.noTienesConQueEsquivarlo"),
			tone: "urgent",
			seconds: multiAttack,
		},
		me.conditions.must_discard && {
			title: t("game:turnSign.teHanSaboteado"),
			detail: t("game:turnSign.descartaUnaCarta"),
			tone: "urgent",
			seconds: sabotage,
		},
	]);

	// Lo que para o cambia la partida para todos
	const critical = active([
		showEndingWaiting && { title: t("game:turnSign.laPartidaSeCancela"), detail: t("game:turnSign.porAbandonoEn10Segundos"), tone: "urgent" },
		showBossWaiting && { title: t("game:turnSign.elJefeSeHaDesconectado"), detail: t("game:turnSign.esperandoSucesion"), tone: "urgent" },
		showActingBossWaiting && {
			title: t("game:turnSign.elJefeEnFuncionesNoResponde"),
			detail: t("game:turnSign.esperandoReconexion"),
			tone: "urgent",
		},
		showInheritanceBanner && {
			title: t("game:turnSign.hayUnNuevoJefe"),
			detail: t("game:turnSign.alguienHaHeredadoElCargoEn"),
			tone: "urgent",
		},
	]);

	// Lo que está resolviendo otro: va debajo del turno
	const pendingMulti = game.pending_multi_attack_targets ?? [];
	const others = [
		pendingMulti.length > 0 && !pendingMulti.some(isMe) && t("game:turnSign.ataqueMasivoEnCursoEnLa"),
		game.pending_single_attack_target &&
			!isMe(game.pending_single_attack_target) &&
			t("game:turnSign.estaDecidiendoSiAsumeElAtaque", { pending_single_attack_target: nameOf(game.pending_single_attack_target) }),
		game.player_pending_sabotage &&
			!isMe(game.player_pending_sabotage) &&
			t("game:turnSign.tieneQueDescartarUnaCarta", { player_pending_sabotage: nameOf(game.player_pending_sabotage) }),
		game.player_in_luck_challenge &&
			!isMe(game.player_in_luck_challenge) &&
			t("game:turnSign.intentaEncontrarElBano", { player_in_luck_challenge: nameOf(game.player_in_luck_challenge) }),
	].filter((text): text is string => !!text);

	const turn = (): Message => {
		if (!game.current_turn) return { title: t("game:turnSign.finDeLaPartida") };
		if (!isMyTurn) {
			return {
				title: t("game:turnSign.juega", { current_turn: nameOf(game.current_turn) }),
				detail: others[0] ?? (me.is_dead ? t("game:turnSign.estasDespedidoPeroPuedesMirar") : t("game:turnSign.esperaTuTurno")),
			};
		}
		const say = (title: string, detail?: string): Message => ({ title, detail, tone: "mine" });
		if (isInfoMode) return say(t("game:turnSign.queHaceEsaCarta"), t("game:turnSign.pulsaUnaParaLeerla"));
		if (isSacrificeMode && !sacrificeCardId) return say(t("game:turnSign.eligeQueSacrificas"), t("game:turnSign.elPrecioDeUsar", { card: selected?.name ?? t("game:turnSign.unaCartaCaotica") }));
		if (isDiscardMode) return say(t("game:turnSign.queDescartas"), t("game:turnSign.marcaCartasOPasivasYConfirma"));
		if (selected?.card_id === 12) return say(t("game:turnSign.quePasivaQuitas"), t("game:turnSign.pulsaLaPasivaDeUnRival"));
		if (selected?.target === "opponent") {
			return say(t("game:turnSign.aQuienSeLaJuegas"), selected.card_id === 1 ? t("game:turnSign.tuAlcanceEs", { name: selected.name, vision_range: me.perks.vision_range ?? 1 }) : selected.name);
		}
		if (selected) return say(selected.name, t("game:turnSign.pulsaUsarCartaParaJugarla"));
		if (others[0]) return say(t("game:turnSign.tuTurno"), others[0]);
		if (spare > 0) return say(t("game:turnSign.tuTurno"), t("game:turnSign.teSobran", { count: spare }));
		return say(t("game:turnSign.tuTurno"), t("game:turnSign.juegaUnaCartaOTermina"));
	};

	// Si la partida se cancela, da igual lo demás; si no, primero lo que te toca a ti
	const queue = showEndingWaiting ? [...critical, ...mine] : [...mine, ...critical];
	const message = queue[0] ?? turn();
	const waiting = queue.length > 0 ? queue.length - 1 + others.length : Math.max(0, others.length - 1);

	const ownClock = message.seconds !== undefined;
	const seconds = ownClock ? message.seconds : queue.length === 0 ? turnTimeLeft : null;
	// Contra bots no hay reloj de turno que parar
	const paused = !ownClock && isTurnPaused && !game.is_solo;
	const clock = paused ? t("game:turnSign.pausa") : seconds == null ? null : ownClock ? `${seconds} s` : formatClock(seconds);

	return (
		<section aria-label={t("game:turnSign.anunciosDeLaPartida")} className={`${styles.sign} ${message.tone ? styles[message.tone] : ""} ${isHandOpen ? styles.raised : ""}`} key={message.tone === "urgent" ? message.title : "turno"}>
			<div className={styles.text} role={message.tone === "urgent" ? "alert" : "status"}>
				<p className={styles.title}>{message.title}</p>
				{message.detail && (
					<p className={styles.detail}>
						{message.detail}
						{waiting > 0 && (
							<span className={styles.more}>
								{" "}
								{t("game:turnSign.masAvisos", { count: waiting })}
							</span>
						)}
					</p>
				)}
				{game.is_solo && me.is_dead && !game.game_over && (
					<button type="button" className={styles.skip} onClick={() => setBotPace("end")}>
						{t("game:turnSign.saltarAlResultado")}
					</button>
				)}
			</div>
			{game.is_solo && isMyTurn && !clock && <span className={styles.free}>{t("game:turnSign.sinLimite")}</span>}
			{clock && (
				<span role="timer" className={`${styles.clock} ${!ownClock && !paused && seconds != null && seconds <= 10 ? styles.low : ""}`}>
					{clock}
				</span>
			)}
		</section>
	);
}

// src/components/game/board/TurnSign.tsx
// La hoja del centro de la mesa. Reúne en un solo sitio lo que antes salía repartido:
// de quién es el turno, el reloj, lo que tienes que hacer y los avisos de la partida.
// Accesibilidad comprobada: SI

import { useAuth } from "../../../hooks/auth/useAuth.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { useTimerStore } from "../../../store/game/useTimerStore.ts";
import { formatClock } from "../lab/GameLabContext.ts";
import styles from "./TurnSign.module.css";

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
	const singleAttack = useTimerStore((state) => state.singleAttackSecondsLeft);
	const multiAttack = useTimerStore((state) => state.multiAttackSecondsLeft);
	const sabotage = useTimerStore((state) => state.sabotageSecondsLeft);
	const { selectedCardId, isDiscardMode, isInfoMode, isSacrificeMode, sacrificeCardId, isHandOpen } = useGameUIStore();

	if (!gameData) return null;
	const { me, game } = gameData;

	const isMe = (id: string | null | undefined) => !!id && String(id) === String(myId);
	const nameOf = (id: string | null | undefined) =>
		game.opponents.find((o) => String(o.id) === String(id))?.name ?? "Alguien";

	const isMyTurn = isMe(game.current_turn);
	const selected = me.cards.find((c) => c.id === selectedCardId);
	const canDodge = me.cards.some((c) => c.card_id === 3);
	const spare = me.cards.length - me.max_hand_size;

	// Lo que te toca resolver a ti
	const mine = active([
		me.combat_state.is_defending_single && {
			title: isMyTurn ? "¡Te están atacando!" : `¡${nameOf(game.current_turn)} te ataca!`,
			detail: canDodge ? "Usa Evasión o asume el daño" : "No tienes con qué esquivarlo",
			tone: "urgent",
			seconds: singleAttack,
		},
		me.combat_state.is_defending_multi && {
			title: "¡Ataque masivo!",
			detail: canDodge ? "Usa Evasión o asume el daño" : "No tienes con qué esquivarlo",
			tone: "urgent",
			seconds: multiAttack,
		},
		me.conditions.must_discard && {
			title: "¡Te han saboteado!",
			detail: "Descarta una carta",
			tone: "urgent",
			seconds: sabotage,
		},
	]);

	// Lo que para o cambia la partida para todos
	const critical = active([
		showEndingWaiting && { title: "La partida se cancela", detail: "Por abandono, en 10 segundos", tone: "urgent" },
		showBossWaiting && { title: "El Jefe se ha desconectado", detail: "Esperando sucesión", tone: "urgent" },
		showActingBossWaiting && {
			title: "El Jefe en funciones no responde",
			detail: "Esperando reconexión",
			tone: "urgent",
		},
		showInheritanceBanner && {
			title: "Hay un nuevo Jefe",
			detail: "Alguien ha heredado el cargo en secreto",
			tone: "urgent",
		},
	]);

	// Lo que está resolviendo otro: va debajo del turno
	const pendingMulti = game.pending_multi_attack_targets ?? [];
	const others = [
		pendingMulti.length > 0 && !pendingMulti.some(isMe) && "Ataque masivo en curso en la oficina",
		game.pending_single_attack_target &&
			!isMe(game.pending_single_attack_target) &&
			`${nameOf(game.pending_single_attack_target)} está decidiendo si asume el ataque`,
		game.player_pending_sabotage &&
			!isMe(game.player_pending_sabotage) &&
			`${nameOf(game.player_pending_sabotage)} tiene que descartar una carta`,
		game.player_in_luck_challenge &&
			!isMe(game.player_in_luck_challenge) &&
			`${nameOf(game.player_in_luck_challenge)} intenta encontrar el baño`,
	].filter((text): text is string => !!text);

	const turn = (): Message => {
		if (!game.current_turn) return { title: "Fin de la partida" };
		if (!isMyTurn) {
			return {
				title: `Juega ${nameOf(game.current_turn)}`,
				detail: others[0] ?? (me.is_dead ? "Estás despedido, pero puedes mirar" : "Espera tu turno"),
			};
		}
		const say = (title: string, detail?: string): Message => ({ title, detail, tone: "mine" });
		if (isInfoMode) return say("¿Qué hace esa carta?", "Pulsa una para leerla");
		if (isSacrificeMode && !sacrificeCardId) return say("Elige qué sacrificas", `Es el precio de usar ${selected?.name ?? "una carta caótica"}`);
		if (isDiscardMode) return say("¿Qué descartas?", "Marca cartas o pasivas y confirma");
		if (selected?.card_id === 12) return say("¿Qué pasiva quitas?", "Pulsa la pasiva de un rival");
		if (selected?.target === "opponent") {
			return say("¿A quién se la juegas?", selected.card_id === 1 ? `${selected.name}: tu alcance es ${me.perks.vision_range ?? 1}` : selected.name);
		}
		if (selected) return say(selected.name, "Pulsa «Usar carta» para jugarla");
		if (others[0]) return say("Tu turno", others[0]);
		if (spare > 0) return say("Tu turno", `Te ${spare === 1 ? "sobra 1 carta" : `sobran ${spare} cartas`}: juega o descarta`);
		return say("Tu turno", "Juega una carta o termina");
	};

	// Si la partida se cancela, da igual lo demás; si no, primero lo que te toca a ti
	const queue = showEndingWaiting ? [...critical, ...mine] : [...mine, ...critical];
	const message = queue[0] ?? turn();
	const waiting = queue.length > 0 ? queue.length - 1 + others.length : Math.max(0, others.length - 1);

	const ownClock = message.seconds !== undefined;
	const seconds = ownClock ? message.seconds : queue.length === 0 ? turnTimeLeft : null;
	const paused = !ownClock && isTurnPaused;
	const clock = paused ? "Pausa" : seconds == null ? null : ownClock ? `${seconds} s` : formatClock(seconds);

	return (
		<section aria-label="Anuncios de la partida" className={`${styles.sign} ${message.tone ? styles[message.tone] : ""} ${isHandOpen ? styles.raised : ""}`} key={message.tone === "urgent" ? message.title : "turno"}>
			<div className={styles.text} role={message.tone === "urgent" ? "alert" : "status"}>
				<p className={styles.title}>{message.title}</p>
				{message.detail && (
					<p className={styles.detail}>
						{message.detail}
						{waiting > 0 && (
							<span className={styles.more}>
								{" "}
								(+{waiting} {waiting === 1 ? "aviso" : "avisos"})
							</span>
						)}
					</p>
				)}
			</div>
			{clock && (
				<span role="timer" className={`${styles.clock} ${!ownClock && !paused && seconds != null && seconds <= 10 ? styles.low : ""}`}>
					{clock}
				</span>
			)}
		</section>
	);
}

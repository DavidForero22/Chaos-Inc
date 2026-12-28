// src/components/game/animations/FinalBlow.tsx
// Las tres viñetas del golpe que cierra la partida. La primera llena la pantalla y las otras dos entran
// encima, ya encajadas. Se pueden saltar, y con «menos movimiento» no salen: se va directo al resultado.
// Accesibilidad comprobada: SI

import { useEffect, useMemo, useRef } from "react";
import type { BasePlayer, FinalBlow as Blow } from "../../../types/live-game.ts";
import { playSound } from "../../../utils/sounds.ts";
import { BLOW_COLORS, flying, rays, thrower, victim, type Weapon } from "../../character/blow.ts";
import styles from "./FinalBlow.module.css";
import { t } from "../../../i18n/index.ts";

interface FinalBlowProps {
	blow: Blow;
	players: Pick<BasePlayer, "id" | "name" | "look">[];
	onDone: () => void;
}

/** Cuándo entra cada viñeta (también en FinalBlow.module.css) y cuándo se acaba */
const SECOND_MS = 850;
const THIRD_MS = 1550;
const END_MS = 3300;
/** Una viñeta suena al encajar, no al empezar a entrar */
const SLIDE_MS = 190;

const weaponOf = ({ card_id, potato }: Pick<Blow, "card_id" | "potato">): Weapon => (card_id === 7 ? "folder" : potato ? "potato" : "stapler");

export function FinalBlow({ blow, players, onDone }: FinalBlowProps) {
	const skip = useRef<HTMLButtonElement>(null);
	const done = useRef(onDone);
	done.current = onDone;
	const weapon = weaponOf(blow);
	const from = players.find((player) => String(player.id) === String(blow.source));
	const to = players.find((player) => String(player.id) === String(blow.target));

	const art = useMemo(() => {
		const colors = BLOW_COLORS[weapon];
		return [
			{ back: rays(colors[0], 50, 60), front: thrower(weapon, from?.look) },
			{ back: rays(colors[1], 100, 50), front: flying(weapon) },
			{ back: rays(colors[2], 30, 45), front: victim(weapon, to?.look) },
		].map(({ back, front }) => ({ back: { __html: back }, front: { __html: front } }));
		// eslint-disable-next-line react-hooks/exhaustive-deps -- los personajes no cambian durante las viñetas
	}, [weapon]);

	useEffect(() => {
		skip.current?.focus({ preventScroll: true });
		const at = (ms: number, act: () => void) => window.setTimeout(act, ms);
		void playSound("panel", 0);
		const timers = [
			at(160, () => void playSound(weapon === "potato" ? "launch" : "throw")),
			at(SECOND_MS + SLIDE_MS, () => {
				void playSound("panel", 1);
				void playSound("miss");
			}),
			at(THIRD_MS + SLIDE_MS, () => {
				void playSound("panel", 2);
				void playSound("hit");
			}),
			at(END_MS, () => done.current()),
		];
		const onKey = (event: KeyboardEvent) => event.key === "Escape" && done.current();
		window.addEventListener("keydown", onKey);
		return () => {
			timers.forEach((timer) => window.clearTimeout(timer));
			window.removeEventListener("keydown", onKey);
		};
	}, [weapon]);

	return (
		<div className={styles.page}>
			<p className="sr-only" role="status">
				{t("game:finalBlow.summary", { source: from?.name ?? "", target: to?.name ?? "" })}
			</p>
			{art.map(({ back, front }, i) => (
				<div key={i} className={styles.panel} data-panel={i + 1} aria-hidden="true">
					<div className={styles.paper}>
						<div className={styles.back} dangerouslySetInnerHTML={back} />
						<div className={styles.front} dangerouslySetInnerHTML={front} />
					</div>
				</div>
			))}
			{/* Se pulsa en cualquier sitio: el botón ocupa toda la pantalla */}
			<button ref={skip} type="button" className={styles.skip} onClick={onDone}>
				{t("game:finalBlow.skip")}
			</button>
		</div>
	);
}

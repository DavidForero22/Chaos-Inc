// src/components/game/overlays/game-over/MatchIntro.tsx
// Antes del periódico, una cosa cada vez: el sello de si has ganado y la nómina con tu experiencia y tus monedas.
// Al final las dos vuelan a su sitio en la página. Es decorativo: el lector de pantalla lee ya el periódico.

import { useEffect, useRef, useState, type RefObject } from "react";
import { useGameStore } from "../../../../store/game/useGameStore.ts";
import { useAuthStore } from "../../../../store/auth/useAuthStore.ts";
import { getLevelProgress, getRankLabel } from "../../../../utils/experience.ts";
import { isAudible, playSound, stopSounds } from "../../../../utils/sounds.ts";
import type { MyData } from "../../../../types/live-game.ts";
import type { XpSummary } from "../../../../types/xp.ts";
import { Payslip } from "./Payslip.tsx";
import styles from "./MatchIntro.module.css";
import { t } from "../../../../i18n/index.ts";

/** Lo que se espera al recuento: si tarda más, lo cuenta el periódico */
const XP_WAIT_MS = 2500;
/** Lo que tarda el saldo en subir y lo que hay, como poco, entre tecla y tecla de la caja */
const COINS_MS = 1350;
const TILL_MS = 50;
const FLIGHT = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Centro en la pantalla, tamaño y giro */
interface Pose {
	x: number;
	y: number;
	scale: number;
	turn: number;
}

const place = (el: HTMLElement, { x, y, scale, turn }: Pose) =>
	`translate(${x - el.offsetWidth / 2}px, ${y - el.offsetHeight / 2}px) rotate(${turn}deg) scale(${scale})`;

/** Sitio que ocupa en el periódico */
function poseOf(target: HTMLElement, el: HTMLElement, turn: number): Pose {
	const box = target.getBoundingClientRect();
	return { x: box.x + box.width / 2, y: box.y + box.height / 2, scale: target.offsetWidth / el.offsetWidth, turn };
}

/** El recuento llega por su propio aviso, un poco después que el resultado */
function waitForXp(signal: AbortSignal): Promise<XpSummary | null> {
	return new Promise((resolve) => {
		const read = () => {
			const summary = useGameStore.getState().xpSummary;
			return summary?.breakdown ? summary : null;
		};
		if (read()) return resolve(read());
		const end = (summary: XpSummary | null) => {
			clearTimeout(timer);
			stop();
			resolve(summary);
		};
		const timer = setTimeout(() => end(null), XP_WAIT_MS);
		const stop = useGameStore.subscribe(() => read() && end(read()));
		signal.addEventListener("abort", () => end(null), { once: true });
	});
}

interface MatchIntroProps {
	verdict: string;
	reason: string;
	hasWon: boolean;
	look: MyData["look"];
	/** El periódico, ya colocado pero sin verse */
	paperRef: RefObject<HTMLDivElement | null>;
	/** Ya puede entrar el periódico */
	onPaper: () => void;
	/** Todo está en su sitio, o se ha saltado */
	onEnd: () => void;
}

export function MatchIntro({ verdict, reason, hasWon, look, paperRef, onPaper, onEnd }: MatchIntroProps) {
	const summary = useGameStore((s) => s.xpSummary);
	const coins = useGameStore((s) => s.coinSummary);
	const [counted, setCounted] = useState(0);
	const [paid, setPaid] = useState(0);
	const [isLeaving, setIsLeaving] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);
	const stampRef = useRef<HTMLElement>(null);
	const reasonRef = useRef<HTMLParagraphElement>(null);
	const slipRef = useRef<HTMLDivElement>(null);
	const printerRef = useRef<HTMLDivElement>(null);
	const actions = useRef({ onPaper, onEnd });
	useEffect(() => {
		actions.current = { onPaper, onEnd };
	});

	// Cualquier tecla o toque lleva al periódico, que es donde están los botones
	const skip = () => {
		stopSounds();
		actions.current.onEnd();
	};
	useEffect(() => {
		window.addEventListener("keydown", skip);
		window.addEventListener("resize", skip);
		return () => {
			window.removeEventListener("keydown", skip);
			window.removeEventListener("resize", skip);
		};
	}, []);

	useEffect(() => {
		const abort = new AbortController();
		const { signal } = abort;
		const root = rootRef.current, stamp = stampRef.current, text = reasonRef.current, printer = printerRef.current;
		if (!root || !stamp || !text || !printer) return;

		// Al saltar o desmontar, lo que quede por hacer se queda sin hacer
		const alive = () => {
			if (signal.aborted) throw signal.reason;
		};
		const wait = async (ms: number) => {
			await new Promise((resolve) => setTimeout(resolve, ms));
			alive();
		};
		const play = async (el: HTMLElement, frames: Keyframe[], duration: number, easing = "ease-out") => {
			Object.assign(el.style, frames.at(-1));
			await el.animate(frames, { duration, easing }).finished;
			alive();
		};
		const count = async (from: number, to: number, duration: number, isTicking = false) => {
			let tick = -1;
			const start = performance.now();
			for (let done = 0; done < 1; ) {
				await new Promise(requestAnimationFrame);
				alive();
				done = Math.min(1, (performance.now() - start) / duration);
				setCounted(from + (to - from) * done);
				if (isTicking && Math.floor(done * 10) > tick) void playSound("count", (tick = Math.floor(done * 10)));
			}
		};
		// El saldo sube deprisa y frena al llegar; suena una tecla cada vez que cambia el número
		const pay = async (total: number) => {
			let shown = 0, key = 0, lastKey = 0;
			const start = performance.now();
			for (let done = 0; done < 1; ) {
				await new Promise(requestAnimationFrame);
				alive();
				const now = performance.now();
				done = Math.min(1, (now - start) / COINS_MS);
				const next = Math.round(total * (1 - (1 - done) ** 3));
				if (next === shown) continue;
				setPaid((shown = next));
				if (now - lastKey >= TILL_MS && done < 0.95) {
					lastKey = now;
					void playSound("till", key++);
				}
			}
			void playSound("chaChing");
			slipRef.current?.querySelector("[data-balance] svg")?.animate([{ scale: 1 }, { scale: 1.28 }, { scale: 1 }], { duration: 280, easing: "ease-out" });
		};

		const run = async () => {
			const W = root.clientWidth, H = root.clientHeight, x = W / 2;
			const fit = (el: HTMLElement, scale: number) => Math.min(scale, (W - 24) / el.offsetWidth);

			// 1. Solo el resultado. El sello cae a la vez que suena
			const big: Pose = { x, y: H * 0.42, scale: fit(stamp, 2.5), turn: -5 };
			await wait(330);
			stamp.style.visibility = "visible";
			await play(stamp, [{ opacity: 0, transform: place(stamp, { ...big, scale: big.scale * 2.4, turn: -15 }) }, { opacity: 1, transform: place(stamp, big) }], 230, "ease-in");
			const below = (pose: Pose) => `translateY(${pose.y + (stamp.offsetHeight * pose.scale) / 2 + 22}px)`;
			void play(text, [{ opacity: 0, transform: below(big) }, { opacity: 1, transform: below(big) }], 300).catch(() => {});
			if (hasWon) throwConfetti(root, x, big.y);
			await wait(isAudible("won") ? 2300 : 1300);

			// 2. Arriba el sello, y abajo se imprime la nómina
			const earned = useAuthStore.getState().isGuest ? null : await waitForXp(signal);
			alive();
			await wait(30);
			const slip = slipRef.current;
			const high: Pose = { x, y: Math.max(H * 0.15, 56), scale: fit(stamp, H < 500 ? 1 : 1.5), turn: -4 };

			if (earned && slip) {
				const h = slip.offsetHeight;
				const scale = Math.min(fit(slip, 1.4), (H * (H < 500 ? 0.48 : 0.56)) / h);
				const mouth = H * 0.88;
				const printed = (part: number) => ({
					transform: place(slip, { x, y: mouth + h * scale * (0.5 - part), scale, turn: 0 }),
					clipPath: `inset(-20px -30px ${(1 - part) * 100}% -30px)`,
				});
				void play(stamp, [{ transform: place(stamp, big) }, { transform: place(stamp, high) }], 420).catch(() => {});
				void play(text, [{ transform: below(big) }, { transform: below(high) }], 420).catch(() => {});
				Object.assign(printer.style, { visibility: "visible", top: `${mouth - 4}px`, width: `${slip.offsetWidth * scale + 40}px` });
				void playSound("slide");
				await play(printer, [{ transform: "translate(-50%, 200px)" }, { transform: "translate(-50%, 0)" }], 380);

				slip.style.visibility = "visible";
				let part = 0;
				const printTo = async (next: number, ms: number) => {
					await play(slip, [printed(part), printed(next)], ms);
					part = next;
				};
				// Se para antes del marco nuevo y del saldo: que no asomen
				const lines = slip.querySelectorAll<HTMLElement>("[data-line]");
				// Con muchos conceptos, cada línea sale más deprisa
				const pace = Math.min(1, 6 / lines.length);
				for (const line of lines) {
					const box = slip.getBoundingClientRect();
					const next = Math.min(1, (line.getBoundingClientRect().bottom - box.top) / box.height + 1 / h);
					void playSound(line.dataset.line === "last" ? "printEnd" : "print");
					await printTo(next, 210 * pace);
					await wait(120 * pace);
				}

				// La barra se llena y se para en cada nivel que pasa
				const total = earned.total_earned;
				let done = 0;
				if (earned.account) {
					const before = earned.account.total_xp - total;
					for (let next = getLevelProgress(before); !next.isMaxLevel && next.xpNeeded - next.xpCurrent <= total - done; next = getLevelProgress(before + done)) {
						const from = done;
						done += next.xpNeeded - next.xpCurrent;
						await count(from, done - 0.01, 900, true);
						await wait(150);
						setCounted(done);
						const hasNewRank = getRankLabel(next.level + 1) !== getRankLabel(next.level);
						void playSound(hasNewRank ? "promotion" : "levelUp");
						throwConfetti(root, x, mouth - h * scale * 0.6);
						await wait(hasNewRank ? 1000 : 650);
					}
				}
				if (done < total) await count(done, total, done ? 350 : 900, !done);
				if (part < 1) {
					if (slip.querySelector("[data-frame], [data-balance]")) void playSound("printEnd");
					await printTo(1, 280);
				}
				const earnedCoins = useGameStore.getState().coinSummary?.total_earned;
				if (earnedCoins) {
					await wait(250);
					await pay(earnedCoins);
				}
				await wait(1200);
			}

			// 3. Entra el periódico y cada cosa va a su sitio
			const paper = paperRef.current;
			const stampSpot = paper?.querySelector<HTMLElement>("[data-stamp]");
			const slipSpot = paper?.querySelector<HTMLElement>("[data-payslip]");
			const stampEnd = stampSpot && poseOf(stampSpot, stamp, -4);
			const slipEnd = slip && slipSpot && poseOf(slipSpot, slip, 0.8);
			const slipStart = slip?.style.transform;
			const stampStart = stamp.style.transform;
			setIsLeaving(true);
			actions.current.onPaper();
			void playSound("slide");
			void play(text, [{ opacity: 1 }, { opacity: 0 }], 200).catch(() => {});
			void play(printer, [{ transform: "translate(-50%, 0)" }, { transform: "translate(-50%, 240px)" }], 260).catch(() => {});
			await wait(480);
			await Promise.all([
				stampEnd && play(stamp, [{ transform: stampStart }, { transform: place(stamp, stampEnd) }], 520, FLIGHT).then(() => void playSound("stamp")),
				earned && slip && slipEnd &&
					// En una pantalla baja su sitio puede quedar fuera de la vista
					play(slip, [{ opacity: 1, transform: slipStart }, { opacity: slipEnd.y > H - 80 ? 0 : 1, transform: place(slip, slipEnd) }], 640, FLIGHT),
			]);
			if (slipEnd && slipEnd.y <= H - 80) void playSound("tape");
			actions.current.onEnd();
		};

		run().catch((error) => {
			// Si algo falla, que no se quede sin periódico
			if (!signal.aborted) {
				console.error(error);
				actions.current.onEnd();
			}
		});
		return () => abort.abort();
	}, [hasWon, paperRef]);

	return (
		<div
			ref={rootRef}
			className={`${styles.intro} ${isLeaving ? styles.leaving : ""}`}
			aria-hidden="true"
			// Al tocar, el foco se queda en el periódico
			onMouseDown={(e) => e.preventDefault()}
			onClick={skip}
		>
			<p ref={reasonRef} className={styles.reason}>{reason}</p>
			<div ref={printerRef} className={styles.printer} />
			{summary?.breakdown && (
				<div className={styles.slip}>
					<Payslip ref={slipRef} summary={summary} coins={coins} hasWon={hasWon} look={look} counted={counted} paid={paid} />
				</div>
			)}
			<strong ref={stampRef} className={`${styles.stamp} ${hasWon ? styles.won : ""}`}>{verdict}</strong>
			{!isLeaving && <span className={styles.skip}>{t("game:gameOverModal.tocaParaSaltar")}</span>}
		</div>
	);
}

const CONFETTI = ["--ar-marca", "--ar-relleno-rojo", "--ar-relleno-secre", "--ar-relleno-beca", "--ar-hueso"];

/** Papelitos que salen de un punto y caen */
function throwConfetti(root: HTMLElement, x: number, y: number) {
	for (let i = 0; i < 40; i++) {
		const piece = document.createElement("i");
		piece.className = styles.confetti;
		piece.style.background = `var(${CONFETTI[i % CONFETTI.length]})`;
		root.append(piece);
		const angle = Math.random() * Math.PI * 2, reach = 80 + Math.random() * 260, spin = Math.random() * 900 - 450;
		const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach * 0.7 - 90;
		piece.animate(
			[
				{ transform: `translate(${x}px, ${y}px)`, easing: "cubic-bezier(0.1, 0.7, 0.4, 1)" },
				{ transform: `translate(${x + dx}px, ${y + dy}px) rotate(${spin / 2}deg)`, offset: 0.35, easing: "ease-in" },
				{ transform: `translate(${x + dx * 1.2}px, ${y + dy + 420}px) rotate(${spin}deg)`, opacity: 0 },
			],
			{ duration: 1500 + Math.random() * 700 },
		).onfinish = () => piece.remove();
	}
}

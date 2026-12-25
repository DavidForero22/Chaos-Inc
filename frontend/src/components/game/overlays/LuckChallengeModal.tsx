// src/components/game/overlays/LuckChallengeModal.tsx
// Prueba del baño: un pasillo con cuatro puertas. Detrás de una está el baño.
// Accesibilidad comprobada: SI

import { useEffect, useState } from "react";
import api from "../../../api/axios.ts";
import { useTimerStore } from "../../../store/game/useTimerStore.ts";
import { playSound } from "../../../utils/sounds.ts";
import { MatchDialog } from "./MatchDialog.tsx";
import styles from "./LuckChallengeModal.module.css";
import { t } from "../../../i18n/index.ts";

const DOORS: Record<string, { name: string; paint: string }> = {
	red: { get name() { return t("game:luckChallengeModal.red_name"); }, paint: "#b0221b" },
	blue: { get name() { return t("game:luckChallengeModal.blue_name"); }, paint: "#1d4f9e" },
	green: { get name() { return t("game:luckChallengeModal.green_name"); }, paint: "#2f6b2a" },
	yellow: { get name() { return t("game:luckChallengeModal.yellow_name"); }, paint: "#d9a514" },
};

type Result = "success" | "fail" | "timeout" | "saved";

const TITLES: Record<Result, string> = {
	get success() { return t("game:luckChallengeModal.success"); },
	get fail() { return t("game:luckChallengeModal.fail"); },
	get timeout() { return t("game:luckChallengeModal.timeout"); },
	get saved() { return t("game:luckChallengeModal.saved"); },
};

interface LuckChallengeModalProps {
	roomId: string;
	/** Las puertas mientras la prueba está en marcha; null si no hay prueba */
	colors: string[] | null;
	isMyTurn: boolean;
	onResult: (success: boolean) => void;
}

export function LuckChallengeModal({
	roomId,
	colors,
	isMyTurn,
	onResult,
}: LuckChallengeModalProps) {
	const isActive = colors !== null;
	// El servidor baraja las puertas en cada actualización: se guarda el primer
	// orden para que no cambien de sitio cuando vas a pulsar
	const [doors, setDoors] = useState<string[] | null>(null);
	const [chosen, setChosen] = useState<string | null>(null);
	const [result, setResult] = useState<Result | null>(null);
	const [connectionLost, setConnectionLost] = useState(false);
	const secondsLeft = useTimerStore((state) => state.luckChallengeSecondsLeft);

	// Empieza la prueba
	const [wasActive, setWasActive] = useState(false);
	if (isActive !== wasActive) {
		setWasActive(isActive);
		if (isActive) {
			setDoors(colors);
			setChosen(null);
			setResult(null);
			setConnectionLost(false);
		}
	}

	// El resultado se queda un momento a la vista
	useEffect(() => {
		if (!result) return;
		const timer = setTimeout(() => setDoors(null), 2800);
		return () => clearTimeout(timer);
	}, [result]);

	const handleChoose = async (color: string) => {
		if (chosen || result) return;
		setChosen(color);
		setConnectionLost(false);

		try {
			const res = await api.post(`/rooms/${roomId}/luck-challenge`, { color });
			const success = res.data._luck_result === "success";
			setResult(success ? "success" : "fail");
			void playSound(success ? "toilet" : "brooms");
			onResult(success);
		} catch {
			// Sin respuesta no se sabe si era el baño: se puede volver a intentar,
			// y si la prueba ya terminó lo dirá el estado de la partida
			setChosen(null);
			setConnectionLost(true);
		}
	};

	// La prueba terminó sin que llegara tu respuesta: manda de quién es el turno
	useEffect(() => {
		if (!isActive && doors && !chosen && !result) {
			setResult(isMyTurn ? "saved" : "timeout");
		}
	}, [isActive, isMyTurn, doors, chosen, result]);

	if (!doors) return null;

	const isWaiting = chosen !== null && !result;
	const text = connectionLost
		? t("game:luckChallengeModal.noHayConexionConLaOficina")
		: isWaiting
			? t("game:luckChallengeModal.preguntandoAlConserje")
			: t("game:luckChallengeModal.teHanPuestoLaxanteEnEl");

	return (
		<MatchDialog
			labelledBy="luck-challenge-title"
			describedBy="luck-challenge-desc"
			className={styles.hall}
		>
			<div className={styles.sign}>
				<div className={styles.words} aria-live="polite">
					<h2 id="luck-challenge-title">{result ? TITLES[result] : t("game:luckChallengeModal.yElBano")}</h2>
					{!result && <p id="luck-challenge-desc">{text}</p>}
				</div>
				{!result && secondsLeft !== null && (
					<span className={styles.clock} role="timer">{t("game:luckChallengeModal.s", { secondsLeft })}</span>
				)}
			</div>

			<div className={styles.wall} role="group" aria-label={t("game:luckChallengeModal.puertas")}>
				{doors.map((color) => {
					const door = DOORS[color] ?? { name: color, paint: "#6b6b6b" };
					const isOpen = chosen === color && (result === "success" || result === "fail");
					return (
						<button
							key={color}
							type="button"
							onClick={() => handleChoose(color)}
							disabled={chosen !== null || result !== null || secondsLeft === null}
							aria-label={t("game:luckChallengeModal.abrirLaPuerta", { name: door.name.toLowerCase() })}
							className={`${styles.door} ${chosen === color ? styles.chosen : ""} ${isOpen ? styles.open : ""}`}
						>
							<span className={styles.frame}>
								{isOpen && (
									<span
										className={`${styles.inside} ${result === "success" ? styles.toilet : ""}`}
									>
										{result === "success" ? t("game:luckChallengeModal.bano") : t("game:luckChallengeModal.escobas")}
									</span>
								)}
								<span className={styles.leaf} style={{ background: door.paint }} />
							</span>
							{door.name}
						</button>
					);
				})}
			</div>
		</MatchDialog>
	);
}

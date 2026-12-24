// src/components/game/overlays/LuckChallengeModal.tsx
// Prueba del baño: un pasillo con cuatro puertas. Detrás de una está el baño.
// Accesibilidad comprobada: SI

import { useEffect, useState } from "react";
import api from "../../../api/axios.ts";
import { useTimerStore } from "../../../store/game/useTimerStore.ts";
import { playSound } from "../../../utils/sounds.ts";
import { MatchDialog } from "./MatchDialog.tsx";
import styles from "./LuckChallengeModal.module.css";

const DOORS: Record<string, { name: string; paint: string }> = {
	red: { name: "Roja", paint: "#b0221b" },
	blue: { name: "Azul", paint: "#1d4f9e" },
	green: { name: "Verde", paint: "#2f6b2a" },
	yellow: { name: "Amarilla", paint: "#d9a514" },
};

type Result = "success" | "fail" | "timeout" | "saved";

const TITLES: Record<Result, string> = {
	success: "¡Era el baño! Sigues con tu turno",
	fail: "Era el cuarto de las escobas. Pierdes el turno",
	timeout: "Demasiado tarde. Pierdes el turno",
	saved: "¡Te has librado! Sigues con tu turno",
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
		? "No hay conexión con la oficina. Elige puerta otra vez."
		: isWaiting
			? "Preguntando al conserje…"
			: "Te han puesto laxante en el café. Una de las cuatro puertas es el baño: si fallas, pierdes el turno.";

	return (
		<MatchDialog
			labelledBy="luck-challenge-title"
			describedBy="luck-challenge-desc"
			className={styles.hall}
		>
			<div className={styles.sign}>
				<div className={styles.words} aria-live="polite">
					<h2 id="luck-challenge-title">{result ? TITLES[result] : "¡¿Y el baño?!"}</h2>
					{!result && <p id="luck-challenge-desc">{text}</p>}
				</div>
				{!result && secondsLeft !== null && (
					<span className={styles.clock} role="timer">
						{secondsLeft} s
					</span>
				)}
			</div>

			<div className={styles.wall} role="group" aria-label="Puertas">
				{doors.map((color) => {
					const door = DOORS[color] ?? { name: color, paint: "#6b6b6b" };
					const isOpen = chosen === color && (result === "success" || result === "fail");
					return (
						<button
							key={color}
							type="button"
							onClick={() => handleChoose(color)}
							disabled={chosen !== null || result !== null || secondsLeft === null}
							aria-label={`Abrir la puerta ${door.name.toLowerCase()}`}
							className={`${styles.door} ${chosen === color ? styles.chosen : ""} ${isOpen ? styles.open : ""}`}
						>
							<span className={styles.frame}>
								{isOpen && (
									<span
										className={`${styles.inside} ${result === "success" ? styles.toilet : ""}`}
									>
										{result === "success" ? "Baño" : "Escobas"}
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

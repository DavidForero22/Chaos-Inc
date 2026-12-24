// src/components/ui/SettingsButton.tsx
// Tuerca de configuración: la misma en la web y en la partida. Las opciones nuevas van
// en la ventana, una debajo de otra.
// Accesibilidad comprobada: SI

import { useCallback, useState } from "react";
import { FaCog, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import { useSettingsStore } from "../../store/ui/useSettingsStore";
import { playAchievementSound } from "../../utils/achievementSound";
import { CloseButton, MatchDialog } from "../game/overlays/MatchDialog";
import styles from "./SettingsButton.module.css";

function VolumeSetting() {
	const volume = useSettingsStore((s) => s.volume);
	const setVolume = useSettingsStore((s) => s.setVolume);
	const Icon = volume === 0 ? FaVolumeMute : FaVolumeUp;
	const text = volume === 0 ? "Silencio" : `${volume} %`;
	// Al soltar suena una muestra
	const preview = () => void playAchievementSound();

	return (
		<div className={styles.row}>
			<label htmlFor="ajuste-volumen">
				<Icon aria-hidden="true" /> Volumen
			</label>
			<output htmlFor="ajuste-volumen">{text}</output>
			<input
				id="ajuste-volumen"
				type="range"
				min={0}
				max={100}
				step={5}
				value={volume}
				aria-valuetext={text}
				onChange={(e) => setVolume(Number(e.target.value))}
				onPointerUp={preview}
				onKeyUp={(e) => /^(Arrow|Home|End|Page)/.test(e.key) && preview()}
			/>
		</div>
	);
}

export function SettingsButton({ className }: { className?: string }) {
	const [isOpen, setIsOpen] = useState(false);
	const handleClose = useCallback(() => setIsOpen(false), []);

	return (
		<>
			<button
				type="button"
				className={className}
				onClick={() => setIsOpen(true)}
				title="Configuración"
				aria-label="Configuración"
				aria-haspopup="dialog"
				aria-expanded={isOpen}
			>
				<FaCog className="w-5 h-5" aria-hidden="true" />
			</button>

			{isOpen && (
				<MatchDialog onClose={handleClose} labelledBy="ajustes-titulo" className={styles.sheet}>
					<div className={styles.head}>
						<h2 id="ajustes-titulo">Configuración</h2>
						<CloseButton onClick={handleClose} />
					</div>
					<VolumeSetting />
				</MatchDialog>
			)}
		</>
	);
}

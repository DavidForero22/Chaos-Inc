// src/components/ui/SettingsButton.tsx
// Tuerca de configuración: la misma en la web y en la partida. Las opciones nuevas van
// en la ventana, una debajo de otra.
// Accesibilidad comprobada: SI

import { useCallback, useState } from "react";
import { FaCog, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import { useSettingsStore } from "../../store/ui/useSettingsStore";
import { playSound } from "../../utils/sounds";
import { CloseButton, MatchDialog } from "../game/overlays/MatchDialog";
import styles from "./SettingsButton.module.css";

function VolumeSetting() {
	const volume = useSettingsStore((s) => s.volume);
	const setSettings = useSettingsStore((s) => s.setSettings);
	const Icon = volume === 0 ? FaVolumeMute : FaVolumeUp;
	const text = volume === 0 ? "Silencio" : `${volume} %`;
	// Al soltar suena una muestra: el aviso que más se repite
	const preview = () => void playSound("turn");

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
				onChange={(e) => setSettings({ volume: Number(e.target.value) })}
				onPointerUp={preview}
				onKeyUp={(e) => /^(Arrow|Home|End|Page)/.test(e.key) && preview()}
			/>
		</div>
	);
}

const SOUND_CHOICES = [
	{ onlyAlerts: false, name: "Todos los sonidos", detail: "Los avisos, los logros y los grandes momentos: cuando empieza, te despiden, ganas…" },
	{ onlyAlerts: true, name: "Solo los avisos", detail: "Cuando te toca, te atacan o se acaba el tiempo." },
];

function SoundsSetting() {
	const onlyAlerts = useSettingsStore((s) => s.onlyAlerts);
	const isSilent = useSettingsStore((s) => s.volume === 0);
	const setSettings = useSettingsStore((s) => s.setSettings);

	return (
		<fieldset className={styles.choices} disabled={isSilent}>
			<legend>Qué suena en la partida</legend>
			{SOUND_CHOICES.map((choice) => (
				<label key={choice.name}>
					<input
						type="radio"
						name="ajuste-sonidos"
						checked={onlyAlerts === choice.onlyAlerts}
						onChange={() => setSettings({ onlyAlerts: choice.onlyAlerts })}
					/>
					<span>
						<strong>{choice.name}</strong>
						{choice.detail}
					</span>
				</label>
			))}
		</fieldset>
	);
}

// TODO: idioma y tema todavía no hacen nada; están a la vista, apagados, para no olvidarlos
const COMING_SOON = [
	{ id: "idioma", name: "Idioma", options: ["Español", "Francés"] },
	{ id: "tema", name: "Tema", options: ["Claro", "Oscuro"] },
];

function ComingSoonSettings() {
	return COMING_SOON.map(({ id, name, options }) => (
		<fieldset key={id} className={styles.soon} disabled>
			<legend>
				{name} <small>Próximamente</small>
			</legend>
			<div className={styles.segments}>
				{options.map((option, i) => (
					<label key={option}>
						<input type="radio" name={`ajuste-${id}`} defaultChecked={i === 0} />
						{option}
					</label>
				))}
			</div>
		</fieldset>
	));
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
					<div className={styles.options}>
						<VolumeSetting />
						<SoundsSetting />
						<ComingSoonSettings />
					</div>
				</MatchDialog>
			)}
		</>
	);
}

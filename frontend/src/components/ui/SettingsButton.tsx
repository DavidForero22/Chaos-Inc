// src/components/ui/SettingsButton.tsx
// Tuerca de configuración: la misma en la web y en la partida. Las opciones nuevas van
// en la ventana, una debajo de otra.
// Accesibilidad comprobada: SI

import { useCallback, useEffect, useState } from "react";
import { FaCog, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import { useSettingsStore } from "../../store/ui/useSettingsStore";
import { playSound } from "../../utils/sounds";
import { CloseButton, DIALOG_LEAVE_MS, MatchDialog } from "../game/overlays/MatchDialog";
import styles from "./SettingsButton.module.css";
import { changeLanguage, LANGUAGES, t, type Language } from "../../i18n";

function VolumeSetting() {
	const volume = useSettingsStore((s) => s.volume);
	const setSettings = useSettingsStore((s) => s.setSettings);
	const Icon = volume === 0 ? FaVolumeMute : FaVolumeUp;
	const text = volume === 0 ? t("common:settingsButton.silencio") : `${volume} %`;
	// Al soltar suena una muestra: el aviso que más se repite
	const preview = () => void playSound("turn");

	return (
		<div className={styles.row}>
			<label htmlFor="ajuste-volumen">
				<Icon aria-hidden="true" />{" "}{t("common:settingsButton.volumen")}</label>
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
	{ onlyAlerts: false, get name() { return t("common:settingsButton.1_name"); }, get detail() { return t("common:settingsButton.1_detail"); } },
	{ onlyAlerts: true, get name() { return t("common:settingsButton.2_name"); }, get detail() { return t("common:settingsButton.2_detail"); } },
];

function SoundsSetting() {
	const onlyAlerts = useSettingsStore((s) => s.onlyAlerts);
	const isSilent = useSettingsStore((s) => s.volume === 0);
	const setSettings = useSettingsStore((s) => s.setSettings);

	return (
		<fieldset className={styles.choices} disabled={isSilent}>
			<legend>{t("common:settingsButton.queSuenaEnLaPartida")}</legend>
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

const THEME_CHOICES = [
	{ tema: "auto", get name() { return t("common:settingsButton.tema_options_auto"); } },
	{ tema: "claro", get name() { return t("common:settingsButton.tema_options_1"); } },
	{ tema: "oscuro", get name() { return t("common:settingsButton.tema_options_2"); } },
] as const;

function ThemeSetting() {
	const current = useSettingsStore((s) => s.tema);
	const setSettings = useSettingsStore((s) => s.setSettings);

	return (
		<fieldset className={styles.theme}>
			<legend>{t("common:settingsButton.tema_name")}</legend>
			<div className={styles.segments}>
				{THEME_CHOICES.map(({ tema, name }) => (
					<label key={tema}>
						<input type="radio" name="ajuste-tema" checked={current === tema} onChange={() => setSettings({ tema })} />
						{name}
					</label>
				))}
			</div>
		</fieldset>
	);
}

function LanguageSetting() {
	const current = useSettingsStore((s) => s.language);
	const setSettings = useSettingsStore((s) => s.setSettings);
	// Se guarda cuando los textos ya han llegado: si la descarga falla, sigue el idioma de antes
	const choose = (language: Language) =>
		void changeLanguage(language).then(() => setSettings({ language }), () => {});

	return (
		<fieldset className={styles.theme}>
			<legend>{t("common:settingsButton.idioma_name")}</legend>
			<div className={styles.segments}>
				{(Object.keys(LANGUAGES) as Language[]).map((language) => (
					<label key={language} lang={language}>
						<input type="radio" name="ajuste-idioma" checked={current === language} onChange={() => choose(language)} />
						{LANGUAGES[language].name}
					</label>
				))}
			</div>
		</fieldset>
	);
}

export function SettingsButton({ className }: { className?: string }) {
	const [state, setState] = useState<"closed" | "open" | "closing">("closed");
	const handleClose = useCallback(() => setState("closing"), []);

	useEffect(() => {
		if (state !== "closing") return;
		const timer = setTimeout(() => setState("closed"), DIALOG_LEAVE_MS);
		return () => clearTimeout(timer);
	}, [state]);

	return (
		<>
			<button
				type="button"
				className={className}
				onClick={() => setState("open")}
				title={t("common:settingsButton.configuracion")}
				aria-label={t("common:settingsButton.configuracion")}
				aria-haspopup="dialog"
				aria-expanded={state === "open"}
			>
				<FaCog className="w-5 h-5" aria-hidden="true" />
			</button>

			{state !== "closed" && (
				<MatchDialog closing={state === "closing"} onClose={handleClose} labelledBy="ajustes-titulo" className={styles.sheet}>
					<div className={styles.head}>
						<h2 id="ajustes-titulo">{t("common:settingsButton.configuracion")}</h2>
						<CloseButton onClick={handleClose} />
					</div>
					<div className={styles.options}>
						<VolumeSetting />
						<SoundsSetting />
						<ThemeSetting />
						<LanguageSetting />
					</div>
				</MatchDialog>
			)}
		</>
	);
}

// src/components/game/board/Office.tsx
// El despacho: pared, suelo y mesa. Es solo decorado; los jugadores van encima.

import type { ReactNode } from "react";
import { OfficeDecor } from "./OfficeDecor.tsx";
import styles from "./Office.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n";

interface OfficeProps {
	label: string;
	children: ReactNode;
}

export function Office({ label, children }: OfficeProps) {
	return (
		<main id="contenido" tabIndex={-1} className={styles.office} aria-label={label}>
			<h1 className="sr-only">{label}</h1>
			<div aria-hidden="true">
				<svg className={styles.window} viewBox="0 0 150 116" stroke="#12100f" strokeWidth="5" strokeLinejoin="round">
					<path d="M4 4h142v102H4z" fill="var(--cielo)" />
					<path d="M8 104V72h22V56h24v28h20V48h26v40h18V66h24v38z" fill="var(--ciudad)" stroke="none" />
					<path d="M75 4v102M4 40h142" fill="none" />
					<path d="M6 13h138M6 22h138M6 31h138" stroke="var(--persiana)" strokeWidth="6" />
					<path d="M-2 110h154" strokeWidth="8" />
				</svg>
				<svg className={styles.chart} viewBox="0 0 134 116" stroke="#12100f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="none">
					<path d="M6 10 126 4 130 102 10 108z" fill="#efe7d2" />
					<path d="M24 28 48 40 64 34 82 66 96 60 112 88m-14 0h14V74" stroke="#c8281f" strokeWidth="6" />
				</svg>
				<div className={styles.floor} />
				<OfficeDecor />
				<div data-shakes className={styles.table} />
			</div>
			{children}
		</main>
	);
}

/** Botones de la esquina: salir, registro, guía… */
export function OfficeTools({ children }: { children: ReactNode }) {
	return (
		<nav className={styles.tools} aria-label={t("game:office.herramientasDePartida")}>
			{children}
		</nav>
	);
}

interface OfficeInfoProps {
	room: string;
	round: number;
	deck: number;
}

export function OfficeInfo({ room, round, deck }: OfficeInfoProps) {
	return (
		<section className={styles.info} aria-label={t("game:office.informacionGeneralDeLaPartida")}><RichText text="game:office.rondaMazo" values={{ room, round, deck }} parts={[<span className={styles.room} />]} /></section>
	);
}

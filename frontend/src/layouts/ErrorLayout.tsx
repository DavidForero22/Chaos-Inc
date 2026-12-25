// src/layouts/ErrorLayout.tsx
// Página de error dentro de la carpeta del archivo: título, textos, la C explotada y un sello rojo.

import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { LogoExploded } from "../components/ui/Logo.tsx";
import styles from "./ErrorLayout.module.css";
import { t } from "../i18n/index.ts";

interface ErrorLayoutProps {
	title: string;
	description: ReactNode;
	subtitle: string;
	buttonText?: string;
	returnPath?: string;
	/** Si se pasa, el botón ejecuta esto en vez de llevar a returnPath */
	onButtonClick?: () => void;
	/** Código del error (404, 403, AUTH-409…), se muestra en el sello */
	code?: string;
	/** Palabra del sello: «No consta», «Denegado», «Completo»… */
	stamp?: string;
	/** Nota a boli junto al sello */
	note?: string;
}

export default function ErrorLayout({
	title,
	description,
	subtitle,
	buttonText = t("common:errorLayout.volverAlInicio"),
	returnPath = "/",
	onButtonClick,
	code,
	stamp = t("common:errorLayout.error"),
	note,
}: ErrorLayoutProps) {
	return (
		<section className={styles.page} aria-labelledby="error-title">
			<div className={styles.text}>
				<h1 id="error-title" className={styles.title}>
					<mark>{title}</mark>
				</h1>
				<div role="status">
					<p className={styles.description}>{description}</p>
					<p className={styles.subtitle}>{subtitle}</p>
				</div>
				{onButtonClick ? (
					<button type="button" className="ar-btn" onClick={onButtonClick}>
						{buttonText}
					</button>
				) : (
					<Link to={returnPath} className="ar-btn">
						{buttonText}
					</Link>
				)}
			</div>

			<div className={styles.side} aria-hidden="true">
				{note && <span className={styles.note}>{note}</span>}
				<LogoExploded className={styles.logo} />
				<div className={styles.stamp}>
					{stamp}
					{code && <small>{t("common:errorLayout.ref", { code })}</small>}
				</div>
			</div>
		</section>
	);
}

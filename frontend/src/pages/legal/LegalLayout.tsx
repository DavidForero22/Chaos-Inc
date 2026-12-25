// src/pages/legal/LegalLayout.tsx
// Lo común de las páginas legales: título, fecha, enlaces entre ellas y ancho de lectura.

import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import PageTitle from "../../components/ui/PageTitle";
import { CONTACT, LEGAL_LINKS, UPDATED_AT } from "../../data/app/legal";
import styles from "./LegalLayout.module.css";
import { t } from "../../i18n";
import { formatDate } from "../../i18n/format.ts";

export function ContactLink() {
	return (
		<a href={CONTACT.href} target="_blank" rel="noopener noreferrer">
			{CONTACT.label}
		</a>
	);
}

export default function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div className={styles.page}>
			<PageTitle title={title} kicker={t("legal:legalLayout.actualizadoEl", { date: formatDate(UPDATED_AT, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) })} />
			<nav className={styles.nav} aria-label={t("legal:legalLayout.paginasLegales")}>
				{LEGAL_LINKS.map((l) => (
					<NavLink key={l.to} to={l.to}>
						{l.label}
					</NavLink>
				))}
			</nav>
			<div className={styles.text}>{children}</div>
		</div>
	);
}

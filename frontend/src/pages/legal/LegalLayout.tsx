// src/pages/legal/LegalLayout.tsx
// Lo común de las páginas legales: título, fecha, enlaces entre ellas y ancho de lectura.

import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import PageTitle from "../../components/ui/PageTitle";
import { CONTACT, LEGAL_LINKS, UPDATED_AT } from "../../data/app/legal";
import styles from "./LegalLayout.module.css";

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
			<PageTitle title={title} kicker={`Actualizado el ${UPDATED_AT}`} />
			<nav className={styles.nav} aria-label="Páginas legales">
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

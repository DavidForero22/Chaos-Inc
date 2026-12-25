// Datos comunes a las páginas legales. Al publicar la web o cambiar de servidor, se tocan aquí.

import { t } from "../../i18n";

export const OWNER = "David Forero";
export const MIN_AGE = 14;
export const UPDATED_AT = "2026-12-24";
export const CONTACT = { label: "LinkedIn", href: "https://www.linkedin.com/in/david-fs/" };

/** Empresa de alojamiento y país del servidor. Sin servidor público, null: OBLIGATORIO rellenarlo antes de publicar */
export const HOSTING: string | null = null;

export const LEGAL_LINKS = [
	{ to: "/legal", get label() { return t("common:legal.1_label"); } },
	{ to: "/privacy", get label() { return t("common:legal.2_label"); } },
	{ to: "/rules", get label() { return t("common:legal.3_label"); } },
	{ to: "/accessibility", get label() { return t("common:legal.4_label"); } },
];

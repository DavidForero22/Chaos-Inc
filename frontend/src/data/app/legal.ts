// Datos comunes a las páginas legales. Al publicar la web o cambiar de servidor, se tocan aquí.

export const OWNER = "David Forero";
export const MIN_AGE = 14;
export const UPDATED_AT = "24 de diciembre de 2026";
export const CONTACT = { label: "LinkedIn", href: "https://www.linkedin.com/in/david-fs/" };

/** Empresa de alojamiento y país del servidor. Sin servidor público, null: OBLIGATORIO rellenarlo antes de publicar */
export const HOSTING: string | null = null;

export const LEGAL_LINKS = [
	{ to: "/legal", label: "Aviso legal" },
	{ to: "/privacy", label: "Privacidad y cookies" },
	{ to: "/rules", label: "Normas de uso" },
	{ to: "/accessibility", label: "Accesibilidad" },
];

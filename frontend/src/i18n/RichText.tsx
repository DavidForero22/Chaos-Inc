// src/i18n/RichText.tsx
// Un texto con partes en negrita, enlaces… En el JSON van como <0>…</0>: el número es su puesto en `parts`.

import type { AnchorHTMLAttributes, ReactElement } from "react";
import { Trans } from "react-i18next";
import type { t } from "./index.ts";

interface RichTextProps {
	text: Parameters<typeof t>[0];
	parts: ReactElement[];
	values?: Record<string, unknown>;
}

/** Enlace a una dirección fija dentro de un RichText (los de la web usan <Link>) */
export const TextLink = ({ children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a>;

export const RichText = ({ text, parts, values }: RichTextProps) => (
	<Trans i18nKey={text as never} components={parts} values={values} />
);

// src/i18n/format.ts
// Fechas, números, orden y listas según el idioma de la web

import { LANGUAGES, currentLanguage } from "./index.ts";

const locale = () => LANGUAGES[currentLanguage()].locale;

export const formatDate = (date: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
	new Date(date).toLocaleDateString(locale(), options);

// `useGrouping: "always"` todavía no está en los tipos de TypeScript de este proyecto
type NumberOptions = Omit<Intl.NumberFormatOptions, "useGrouping"> & { useGrouping?: boolean | "always" };

export const formatNumber = (value: number, options?: NumberOptions) =>
	value.toLocaleString(locale(), options as Intl.NumberFormatOptions);

/** Para ordenar nombres: sin distinguir mayúsculas ni tildes */
export const compareText = (a: string, b: string, options?: Intl.CollatorOptions) => a.localeCompare(b, locale(), options);

/** «A, B y C» */
export const formatList = (items: string[]) => new Intl.ListFormat(locale(), { type: "conjunction" }).format(items);

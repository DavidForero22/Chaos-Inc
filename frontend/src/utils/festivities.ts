// src/utils/festivities.ts
// Calendario de las fiestas que decoran la web. Se mira la fecha del dispositivo del visitante.

export type Festivity = "chinese" | "patrick" | "easter" | "halloween" | "christmas";

const FESTIVITIES: Festivity[] = ["chinese", "patrick", "easter", "halloween", "christmas"];

/** Días de decoración antes y después de las fiestas de fecha variable */
const MARGIN = 5;

/**
 * Año Nuevo Chino, [mes, día]. Va a mano: el calendario chino del navegador falla
 * por un día algunos años (2027 y 2030). Hay que ampliarla antes de 2038.
 */
const CHINESE_NEW_YEAR: Record<number, [number, number]> = {
	2026: [2, 17],
	2027: [2, 6],
	2028: [1, 26],
	2029: [2, 13],
	2030: [2, 3],
	2031: [1, 23],
	2032: [2, 11],
	2033: [1, 31],
	2034: [2, 19],
	2035: [2, 8],
	2036: [1, 28],
	2037: [2, 15],
};

/** Domingo de Pascua, [mes, día] (algoritmo gregoriano anónimo) */
export function easterSunday(year: number): [number, number] {
	const a = year % 19;
	const b = Math.floor(year / 100);
	const c = year % 100;
	const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
	const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
	const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
	return [Math.floor(f / 31), (f % 31) + 1];
}

/** Número de día sin horas, para restar fechas sin que afecte el cambio de hora */
const dayNumber = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day) / 86_400_000;

/** Fiesta que toca en una fecha, o null si es un día normal */
export function festivityOn(date: Date): Festivity | null {
	const year = date.getFullYear();
	const today = dayNumber(year, date.getMonth() + 1, date.getDate());
	const between = (from: [number, number], to: [number, number]) => today >= dayNumber(year, ...from) && today <= dayNumber(year, ...to);
	const around = (day: [number, number] | undefined) => !!day && Math.abs(today - dayNumber(year, ...day)) <= MARGIN;

	if (around(CHINESE_NEW_YEAR[year])) return "chinese";
	if (between([3, 8], [3, 17])) return "patrick";
	if (around(easterSunday(year))) return "easter";
	if (between([10, 26], [11, 4])) return "halloween";
	if (between([12, 22], [12, 31])) return "christmas";
	return null;
}

/**
 * Fiesta de hoy. Solo en desarrollo se puede forzar con ?fiesta=halloween (o ?fiesta=no para
 * quitarla); se recuerda en la pestaña hasta abrir ?fiesta=hoy.
 */
export function currentFestivity(): Festivity | null {
	if (import.meta.env.DEV) {
		const asked = new URLSearchParams(location.search).get("fiesta");
		if (asked) sessionStorage.setItem("fiesta", asked);
		const forced = sessionStorage.getItem("fiesta");
		if (forced === "no") return null;
		const match = FESTIVITIES.find((festivity) => festivity === forced);
		if (match) return match;
	}
	return festivityOn(new Date());
}

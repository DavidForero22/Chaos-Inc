// src/utils/serverLog.ts
// Frases del registro que manda el servidor como clave y datos (App\Support\GameLog): aquí se escriben en el idioma de la web.

import { CARD_NAMES } from "../data/game/cards.ts";
import { t } from "../i18n/index.ts";
import { formatList } from "../i18n/format.ts";
import type gameTexts from "../locales/es/game.json";

type WithoutPlural<Key> = Key extends `${infer Base}_${"one" | "other"}` ? Base : Key;

export interface ServerLogLine {
	key: WithoutPlural<keyof typeof gameTexts.log>;
	params: Record<string, string | number | (string | number)[]>;
}

/** Lista de nombres que decide si la frase va en singular o en plural */
const COUNTED = "dodgers";

function writeLine({ key, params }: ServerLogLine) {
	const values: Record<string, string | number> = {};
	for (const [name, value] of Object.entries(params)) {
		if (!Array.isArray(value)) values[name] = value;
		else values[name] = formatList(value.map((item) => (name === "perks" ? (CARD_NAMES[Number(item)] ?? "") : String(item))));
		if (name === COUNTED && Array.isArray(value)) values.count = value.length;
	}
	return t(`game:log.${key}`, values as never) as unknown as string;
}

export const writeLog = (lines: ServerLogLine[]) => lines.map(writeLine).join(" ");

/** ¿Alguna de las frases nombra a este jugador? */
export const mentions = (lines: ServerLogLine[], name: string) =>
	lines.some(({ params }) => Object.values(params).flat().includes(name));

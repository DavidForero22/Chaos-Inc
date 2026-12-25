// src/data/game/cards.ts

/** Nombre de cada carta. Tiene que coincidir con backend/lang/{idioma}/cards.php */
import { t } from "../../i18n";

export const CARD_NAMES: Record<number, string> = {
	get 1() { return t("game:cards.1"); },
	get 2() { return t("game:cards.2"); },
	get 3() { return t("game:cards.3"); },
	get 4() { return t("game:cards.4"); },
	get 5() { return t("game:cards.5"); },
	get 6() { return t("game:cards.6"); },
	get 7() { return t("game:cards.7"); },
	get 8() { return t("game:cards.8"); },
	get 9() { return t("game:cards.9"); },
	get 10() { return t("game:cards.10"); },
	get 11() { return t("game:cards.11"); },
	get 12() { return t("game:cards.12"); },
	get 13() { return t("game:cards.13"); },
	get 14() { return t("game:cards.14"); },
	get 15() { return t("game:cards.15"); },
	get 16() { return t("game:cards.16"); },
	get 17() { return t("game:cards.17"); },
};

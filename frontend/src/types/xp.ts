export interface XpBreakdown {
	base: number;
	eliminations: {
		count: number;
		xp: number;
	};
	mvp: number; // 0 si no fue MVP
}

export interface XpAccount {
	total_xp: number;
	level: number;
	xp_current: number; // XP acumulado dentro del nivel actual
	xp_needed: number; // Coste total del nivel actual (para la barra)
}

export interface XpSummary {
	breakdown: XpBreakdown;
	total_earned: number;
	share: number; // Porcentaje aplicado, según las personas de la mesa
	account: XpAccount | null; // null para guests
}

/** Las monedas de la partida (CoinService::payMatch). Los invitados no cobran */
export interface CoinSummary {
	breakdown: {
		finish: number;
		win: number; // 0 si ha perdido
		eliminations: { count: number; coins: number }; // Solo rivales
		mvp: number;
		first_match: number; // 0 si no es la primera
		achievements: { count: number; coins: number };
		ranks: { levels: number[]; coins: number };
	};
	total_earned: number;
	share: number;
	short: boolean; // Media jornada: ha durado poco y paga la mitad
	balance: number; // Con lo ganado ya sumado
}

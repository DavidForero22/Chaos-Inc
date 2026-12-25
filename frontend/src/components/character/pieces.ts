// src/components/character/pieces.ts
// Las piezas entre las que se elige y sus nombres. Para añadir una: ponla aquí, dibújala
// en draw.ts y apúntala en backend/app/Support/CharacterLook.php, que es quien la valida. Si se desbloquea
// con un logro, añádela también a LOCKS (aquí) y a LOCKED (allí).

const PIECES = {
	gender: { hombre: "Hombre", mujer: "Mujer" },
	head: { cuadrada: "Cuadrada", larga: "Larga", ancha: "Ancha", pera: "Pera", bombilla: "Bombilla", papada: "Papada", chad: "Chad" },
	skin: { "#f0c9a8": "Clara", "#d99a86": "Rosada", "#c98a5a": "Tostada", "#8a5a3c": "Morena", "#5e3c2b": "Oscura", "#a98bb0": "Lila", "#86a69c": "Verdosa", "#e2c25a": "Amarilla" },
	hair: { corto: "Corto", pompadour: "Pompadour", rizado: "Rizado", calva: "Tres pelos", afro: "Afro", larga: "Melena", rizos: "Rizos largos", monos: "Dos moños", coleta: "Coleta", trenzas: "Trenzas" },
	tint: { "#211814": "Negro", "#5b3a22": "Castaño", "#b3421f": "Pelirrojo", "#e2c274": "Rubio", "#8d8d88": "Canoso", "#3f7f8c": "Azul" },
	facial: { nada: "Sin vello", bigote: "Bigote", perilla: "Perilla", barba: "Barba", barbon: "Barba larga", patillas: "Patillas", manillar: "De manillar", uniceja: "Uniceja" },
	outfit: { traje: "Traje", camisa: "Camisa", sudadera: "Sudadera", chaleco: "Chaleco", tirantes: "Tirantes", hawaiana: "Hawaiana", laboratorio: "Bata de laboratorio", limpieza: "Mono de limpieza", peto: "Peto de piquete", tang: "Chaqueta Tang", navidad: "Suéter de Navidad" },
	color: { "#7a2f3a": "Granate", "#33405e": "Azul marino", "#5c7a3f": "Verde", "#6a4c86": "Morado", "#2f6b63": "Verde azulado", "#c0562c": "Naranja", "#4b4b50": "Gris", "#c79a2e": "Mostaza" },
	glasses: { nada: "Sin gafas", pasta: "De pasta", monoculo: "Monóculo", sol: "De sol", lectura: "De lectura", bigshot: "De pez gordo", empollon: "De empollón", pasamontanas: "Pasamontañas", puro: "Puro", parche: "Parche", espectro: "Máscara de espectro" },
	hat: { nada: "Sin gorro", gorra: "Gorra", cascos: "Cascos", cono: "Cono", obra: "Casco de obra", corona: "Corona", fiesta: "De fiesta", sheriff: "De sheriff", duende: "Chistera de duende", conejo: "Orejas de conejo" },
	mood: { neutral: "Neutral", enfadado: "Enfadado", distraido: "Distraído", tonto: "Tonto", confiado: "Confiado", codicioso: "Codicioso", herido: "Herido", triste: "Triste", empanado: "Empanado", traumatizado: "Traumatizado" },
} as const;

export type Piece = keyof typeof PIECES;
export type CharacterLook = { [P in Piece]: keyof (typeof PIECES)[P] };
/** Las dos últimas las pone la partida: a un punto de caer y despedido */
export type Mood = CharacterLook["mood"] | "agobiado" | "despedido";

/**
 * Piezas que hay que ganarse y el logro que las abre («win» es ganar cualquier partida y
 * «platinum», tener todos los logros).
 * La lista que manda es LOCKED, en CharacterLook.php: sin el logro, el servidor no las guarda.
 */
const LOCKS: { [P in Piece]?: Partial<Record<CharacterLook[P], string>> } = {
	head: { papada: "ach_library_rat", chad: "platinum" },
	facial: { patillas: "ach_play_25", manillar: "ach_no_confidence", uniceja: "ach_grudge" },
	outfit: { hawaiana: "ach_open_bar", laboratorio: "ach_middle_manager", limpieza: "ach_empty_desk", peto: "ach_win_unionist", tang: "ach_lunar_new_year", navidad: "ach_christmas" },
	glasses: { bigshot: "ach_triple_kill", empollon: "ach_library_rat", pasamontanas: "ach_clean_hands", puro: "ach_win_boss", parche: "ach_sold_world", espectro: "ach_halloween" },
	hat: { corona: "win", fiesta: "ach_company_birthday", sheriff: "ach_last_unionist", duende: "ach_st_patrick", conejo: "ach_easter" },
	mood: { codicioso: "ach_luck", herido: "ach_one_hp", triste: "ach_fired_by_boss", empanado: "ach_no_defense", traumatizado: "ach_failed_mass_attack" },
};

/** Lo que abre una pieza, o undefined si es de las libres */
export const lockOf = (piece: Piece, value: string) => (LOCKS[piece] as Record<string, string> | undefined)?.[value];

/** Si se puede llevar: las libres siempre; las demás, cuando están entre las desbloqueadas («hat.corona») */
export const canWear = (piece: Piece, value: string, unlocked: readonly string[] = []) =>
	!lockOf(piece, value) || unlocked.includes(`${piece}.${value}`);

export const PIECE_KEYS = Object.keys(PIECES) as Piece[];

export const optionsOf = (piece: Piece) => Object.keys(PIECES[piece]);

/** Nombre de una opción. Las caras concuerdan con el género */
export function labelOf(piece: Piece, value: string, gender: CharacterLook["gender"]) {
	const label = (PIECES[piece] as Record<string, string>)[value];
	return piece === "mood" && gender === "mujer" ? label.replace(/o$/, "a") : label;
}

/** Pestaña del editor donde está cada pieza que se puede desbloquear */
const PLACES: Partial<Record<Piece, string>> = { head: "cabeza", facial: "vello", outfit: "ropa", glasses: "gafas", hat: "gorro", mood: "cara" };

/** Piezas que abre un logro, para contarlo en el aviso: «Hawaiana (ropa)» */
export function piecesOf(achievementId: string) {
	return PIECE_KEYS.flatMap((piece) =>
		optionsOf(piece)
			.filter((value) => lockOf(piece, value) === achievementId)
			.map((value) => `${labelOf(piece, value, "hombre")} (${PLACES[piece]})`),
	);
}

export const DEFAULT_LOOK: CharacterLook = {
	gender: "hombre",
	head: "cuadrada",
	skin: "#f0c9a8",
	hair: "corto",
	tint: "#211814",
	facial: "nada",
	outfit: "traje",
	color: "#7a2f3a",
	glasses: "nada",
	hat: "nada",
	mood: "neutral",
};

/** Deja pasar solo piezas que existen; lo que falte o no se conozca vuelve a lo básico */
export function toLook(value: unknown): CharacterLook {
	const look = (value && typeof value === "object" ? value : {}) as Record<string, string>;
	return Object.fromEntries(
		PIECE_KEYS.map((piece) => [piece, Object.hasOwn(PIECES[piece], look[piece]) ? look[piece] : DEFAULT_LOOK[piece]]),
	) as CharacterLook;
}

/** Peinados que salen al azar con cada género. A mano se puede elegir cualquiera */
const RANDOM_HAIR: Record<CharacterLook["gender"], CharacterLook["hair"][]> = {
	hombre: ["corto", "pompadour", "rizado", "calva", "afro"],
	mujer: ["larga", "rizos", "monos", "coleta", "trenzas"],
};

/**
 * Un personaje al azar, gesto incluido salvo que se pida uno fijo; los complementos salen menos
 * para no recargarlo. El pelo va con el género, las mujeres salen sin vello, y las piezas especiales solo si están desbloqueadas.
 */
export function randomLook(mood?: CharacterLook["mood"], unlocked: readonly string[] = []): CharacterLook {
	const pick = (piece: Piece) => {
		const options = optionsOf(piece).filter((value) => canWear(piece, value, unlocked));
		const optional = piece === "facial" || piece === "glasses" || piece === "hat";
		return optional && Math.random() < 0.4 ? "nada" : options[Math.floor(Math.random() * options.length)];
	};
	const look = toLook({ ...Object.fromEntries(PIECE_KEYS.map((piece) => [piece, pick(piece)])), ...(mood && { mood }) });
	const hairs = RANDOM_HAIR[look.gender];
	const hair = hairs[Math.floor(Math.random() * hairs.length)];
	return { ...look, hair, facial: look.gender === "mujer" ? "nada" : look.facial };
}

export const sameLook = (a: CharacterLook, b: CharacterLook) => PIECE_KEYS.every((piece) => a[piece] === b[piece]);

// src/components/character/pieces.ts
// Las piezas entre las que se elige y sus nombres. Para añadir una: ponla aquí, dibújala
// en draw.ts y apúntala en backend/app/Support/CharacterLook.php, que es quien la valida.

const PIECES = {
	gender: { hombre: "Hombre", mujer: "Mujer" },
	head: { cuadrada: "Cuadrada", larga: "Larga", ancha: "Ancha", pera: "Pera" },
	skin: { "#f0c9a8": "Clara", "#d99a86": "Rosada", "#c98a5a": "Tostada", "#8a5a3c": "Morena", "#5e3c2b": "Oscura", "#a98bb0": "Lila", "#86a69c": "Verdosa", "#e2c25a": "Amarilla" },
	hair: { corto: "Corto", pompadour: "Pompadour", rizado: "Rizado", calva: "Tres pelos", larga: "Melena", media: "Con flequillo", mono: "Moño", coleta: "Coleta" },
	tint: { "#211814": "Negro", "#5b3a22": "Castaño", "#b3421f": "Pelirrojo", "#e2c274": "Rubio", "#8d8d88": "Canoso", "#3f7f8c": "Azul" },
	facial: { nada: "Sin vello", bigote: "Bigote", perilla: "Perilla", barba: "Barba" },
	outfit: { traje: "Traje", camisa: "Camisa", sudadera: "Sudadera", chaleco: "Chaleco" },
	color: { "#7a2f3a": "Granate", "#33405e": "Azul marino", "#5c7a3f": "Verde", "#6a4c86": "Morado", "#2f6b63": "Verde azulado", "#c0562c": "Naranja", "#4b4b50": "Gris", "#c79a2e": "Mostaza" },
	glasses: { nada: "Sin gafas", pasta: "De pasta", monoculo: "Monóculo", sol: "De sol" },
	hat: { nada: "Sin gorro", gorra: "Gorra", cascos: "Cascos", cono: "Cono", corona: "Corona", fiesta: "De fiesta" },
	mood: { neutral: "Neutral", enfadado: "Enfadado", distraido: "Distraído", tonto: "Tonto" },
} as const;

export type Piece = keyof typeof PIECES;
export type CharacterLook = { [P in Piece]: keyof (typeof PIECES)[P] };
/** Las dos últimas las pone la partida: a un punto de caer y despedido */
export type Mood = CharacterLook["mood"] | "agobiado" | "despedido";

export const PIECE_KEYS = Object.keys(PIECES) as Piece[];

export const optionsOf = (piece: Piece) => Object.keys(PIECES[piece]);

/** Nombre de una opción. Las caras concuerdan con el género */
export function labelOf(piece: Piece, value: string, gender: CharacterLook["gender"]) {
	const label = (PIECES[piece] as Record<string, string>)[value];
	return piece === "mood" && gender === "mujer" ? label.replace(/o$/, "a") : label;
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

/** Un personaje al azar, gesto incluido salvo que se pida uno fijo; los complementos salen menos para no recargarlo */
export function randomLook(mood?: CharacterLook["mood"]): CharacterLook {
	const pick = (piece: Piece) => {
		const options = optionsOf(piece);
		const optional = piece === "facial" || piece === "glasses" || piece === "hat";
		return optional && Math.random() < 0.4 ? "nada" : options[Math.floor(Math.random() * options.length)];
	};
	return toLook({ ...Object.fromEntries(PIECE_KEYS.map((piece) => [piece, pick(piece)])), ...(mood && { mood }) });
}

export const sameLook = (a: CharacterLook, b: CharacterLook) => PIECE_KEYS.every((piece) => a[piece] === b[piece]);

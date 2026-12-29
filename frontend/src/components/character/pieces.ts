// src/components/character/pieces.ts
// Las piezas entre las que se elige y sus nombres. Las dos últimas, el marco y el fondo, son de la foto (frames.ts). Para añadir una: ponla aquí, dibújala
// en draw.ts y apúntala en backend/app/Support/CharacterLook.php, que es quien la valida. Si se desbloquea
// con un logro, añádela también a LOCKS (aquí) y a LOCKED (allí); si va por nivel, a LEVELS y BY_LEVEL, y si cuesta monedas, a COINS en los dos sitios.

import { t } from "../../i18n";
import type { Gesture } from "./gestures";

const PIECES = {
	gender: { get hombre() { return t("character:pieces.gender_hombre"); }, get mujer() { return t("character:pieces.gender_mujer"); } },
	head: { get cuadrada() { return t("character:pieces.head_cuadrada"); }, get larga() { return t("character:pieces.head_larga"); }, get ancha() { return t("character:pieces.head_ancha"); }, get pera() { return t("character:pieces.head_pera"); }, get bombilla() { return t("character:pieces.head_bombilla"); }, get papada() { return t("character:pieces.head_papada"); }, get chad() { return t("character:pieces.head_chad"); } },
	skin: { get "#f0c9a8"() {
		return t("character:pieces.skin_#f0c9a8");
	}, get "#d99a86"() {
		return t("character:pieces.skin_#d99a86");
	}, get "#c98a5a"() {
		return t("character:pieces.skin_#c98a5a");
	}, get "#8a5a3c"() {
		return t("character:pieces.skin_#8a5a3c");
	}, get "#5e3c2b"() {
		return t("character:pieces.skin_#5e3c2b");
	}, get "#a98bb0"() {
		return t("character:pieces.skin_#a98bb0");
	}, get "#86a69c"() {
		return t("character:pieces.skin_#86a69c");
	}, get "#e2c25a"() {
		return t("character:pieces.skin_#e2c25a");
	} },
	hair: { get corto() { return t("character:pieces.hair_corto"); }, get pompadour() { return t("character:pieces.hair_pompadour"); }, get rizado() { return t("character:pieces.hair_rizado"); }, get calva() { return t("character:pieces.hair_calva"); }, get afro() { return t("character:pieces.hair_afro"); }, get larga() { return t("character:pieces.hair_larga"); }, get rizos() { return t("character:pieces.hair_rizos"); }, get monos() { return t("character:pieces.hair_monos"); }, get coleta() { return t("character:pieces.hair_coleta"); }, get trenzas() { return t("character:pieces.hair_trenzas"); } },
	tint: { get "#211814"() {
		return t("character:pieces.tint_#211814");
	}, get "#5b3a22"() {
		return t("character:pieces.tint_#5b3a22");
	}, get "#b3421f"() {
		return t("character:pieces.tint_#b3421f");
	}, get "#e2c274"() {
		return t("character:pieces.tint_#e2c274");
	}, get "#8d8d88"() {
		return t("character:pieces.tint_#8d8d88");
	}, get "#3f7f8c"() {
		return t("character:pieces.tint_#3f7f8c");
	} },
	facial: { get nada() { return t("character:pieces.facial_nada"); }, get bigote() { return t("character:pieces.facial_bigote"); }, get perilla() { return t("character:pieces.facial_perilla"); }, get barba() { return t("character:pieces.facial_barba"); }, get barbon() { return t("character:pieces.facial_barbon"); }, get patillas() { return t("character:pieces.facial_patillas"); }, get manillar() { return t("character:pieces.facial_manillar"); }, get uniceja() { return t("character:pieces.facial_uniceja"); } },
	outfit: { get traje() { return t("character:pieces.outfit_traje"); }, get camisa() { return t("character:pieces.outfit_camisa"); }, get sudadera() { return t("character:pieces.outfit_sudadera"); }, get chaleco() { return t("character:pieces.outfit_chaleco"); }, get tirantes() { return t("character:pieces.outfit_tirantes"); }, get hawaiana() { return t("character:pieces.outfit_hawaiana"); }, get laboratorio() { return t("character:pieces.outfit_laboratorio"); }, get limpieza() { return t("character:pieces.outfit_limpieza"); }, get peto() { return t("character:pieces.outfit_peto"); }, get tang() { return t("character:pieces.outfit_tang"); }, get navidad() { return t("character:pieces.outfit_navidad"); }, get polo() { return t("character:pieces.outfit_polo"); }, get remangada() { return t("character:pieces.outfit_remangada"); }, get rombos() { return t("character:pieces.outfit_rombos"); }, get acolchado() { return t("character:pieces.outfit_acolchado"); }, get cuelloalto() { return t("character:pieces.outfit_cuelloalto"); }, get diplomatico() { return t("character:pieces.outfit_diplomatico"); }, get esmoquin() { return t("character:pieces.outfit_esmoquin"); }, get pieles() { return t("character:pieces.outfit_pieles"); }, get batin() { return t("character:pieces.outfit_batin"); }, get billetes() { return t("character:pieces.outfit_billetes"); } },
	color: { get "#7a2f3a"() {
		return t("character:pieces.color_#7a2f3a");
	}, get "#33405e"() {
		return t("character:pieces.color_#33405e");
	}, get "#5c7a3f"() {
		return t("character:pieces.color_#5c7a3f");
	}, get "#6a4c86"() {
		return t("character:pieces.color_#6a4c86");
	}, get "#2f6b63"() {
		return t("character:pieces.color_#2f6b63");
	}, get "#c0562c"() {
		return t("character:pieces.color_#c0562c");
	}, get "#4b4b50"() {
		return t("character:pieces.color_#4b4b50");
	}, get "#c79a2e"() {
		return t("character:pieces.color_#c79a2e");
	} },
	glasses: { get nada() { return t("character:pieces.glasses_nada"); }, get pasta() { return t("character:pieces.glasses_pasta"); }, get monoculo() { return t("character:pieces.glasses_monoculo"); }, get sol() { return t("character:pieces.glasses_sol"); }, get lectura() { return t("character:pieces.glasses_lectura"); }, get bigshot() { return t("character:pieces.glasses_bigshot"); }, get empollon() { return t("character:pieces.glasses_empollon"); }, get pasamontanas() { return t("character:pieces.glasses_pasamontanas"); }, get puro() { return t("character:pieces.glasses_puro"); }, get parche() { return t("character:pieces.glasses_parche"); }, get espectro() { return t("character:pieces.glasses_espectro"); }, get ojos() { return t("character:pieces.glasses_ojos"); }, get pepino() { return t("character:pieces.glasses_pepino"); }, get vr() { return t("character:pieces.glasses_vr"); } },
	hat: { get nada() { return t("character:pieces.hat_nada"); }, get gorra() { return t("character:pieces.hat_gorra"); }, get cascos() { return t("character:pieces.hat_cascos"); }, get cono() { return t("character:pieces.hat_cono"); }, get obra() { return t("character:pieces.hat_obra"); }, get corona() { return t("character:pieces.hat_corona"); }, get fiesta() { return t("character:pieces.hat_fiesta"); }, get sheriff() { return t("character:pieces.hat_sheriff"); }, get duende() { return t("character:pieces.hat_duende"); }, get conejo() { return t("character:pieces.hat_conejo"); } },
	mood: { get neutral() { return t("character:pieces.mood_neutral"); }, get enfadado() { return t("character:pieces.mood_enfadado"); }, get distraido() { return t("character:pieces.mood_distraido"); }, get tonto() { return t("character:pieces.mood_tonto"); }, get confiado() { return t("character:pieces.mood_confiado"); }, get codicioso() { return t("character:pieces.mood_codicioso"); }, get herido() { return t("character:pieces.mood_herido"); }, get triste() { return t("character:pieces.mood_triste"); }, get empanado() { return t("character:pieces.mood_empanado"); }, get traumatizado() { return t("character:pieces.mood_traumatizado"); } },
	frame: { get base() { return t("character:pieces.frame_base"); }, get fragil() { return t("character:pieces.frame_fragil"); }, get clip() { return t("character:pieces.frame_clip"); }, get material() { return t("character:pieces.frame_material"); }, get fajo() { return t("character:pieces.frame_fajo"); }, get aro() { return t("character:pieces.frame_aro"); }, get torre() { return t("character:pieces.frame_torre"); }, get regleta() { return t("character:pieces.frame_regleta"); }, get caja() { return t("character:pieces.frame_caja"); }, get paracaidas() { return t("character:pieces.frame_paracaidas"); }, get oleo() { return t("character:pieces.frame_oleo"); } },
	backdrop: { get liso() { return t("character:pieces.backdrop_liso"); }, get playa() { return t("character:pieces.backdrop_playa"); }, get gatito() { return t("character:pieces.backdrop_gatito"); }, get croma() { return t("character:pieces.backdrop_croma"); }, get servidores() { return t("character:pieces.backdrop_servidores"); } },
} as const;

/**
 * Aceros de los bots, en lugar del color de piel. No salen en el editor ni se pueden guardar: los reparte
 * el servidor con CharacterLook::steel(), que lleva la misma lista.
 */
const STEELS = ["#aab6bd", "#b7a58c", "#9fb0ae", "#bcc3c4"] as const;
type Steel = (typeof STEELS)[number];
const isSteel = (skin: string) => (STEELS as readonly string[]).includes(skin);

export type Piece = keyof typeof PIECES;
export type CharacterLook = { [P in Piece]: keyof (typeof PIECES)[P] | (P extends "skin" ? Steel : never) };

/** Los de acero se dibujan de chapa y remaches (robot.ts) */
export const isRobot = ({ skin }: Pick<CharacterLook, "skin">) => isSteel(skin);

/** A un punto de caer y despedido los pone la partida; los gestos, las animaciones de la mesa */
export type Mood = CharacterLook["mood"] | "agobiado" | "despedido" | Gesture;

/**
 * Piezas que hay que ganarse y el logro que las abre («win» es ganar cualquier partida y
 * «platinum», tener todos los logros).
 * La lista que manda es LOCKED, en CharacterLook.php: sin el logro, el servidor no las guarda.
 */
const LOCKS: { [P in Piece]?: Partial<Record<CharacterLook[P], string>> } = {
	head: { papada: "ach_library_rat", chad: "platinum" },
	facial: { patillas: "ach_play_25", manillar: "ach_no_confidence", uniceja: "ach_grudge" },
	outfit: { hawaiana: "ach_open_bar", laboratorio: "ach_middle_manager", limpieza: "ach_empty_desk", peto: "ach_win_unionist", tang: "ach_lunar_new_year", navidad: "ach_christmas", billetes: "ach_whole_shop" },
	glasses: { bigshot: "ach_triple_kill", empollon: "ach_library_rat", pasamontanas: "ach_clean_hands", puro: "ach_win_boss", parche: "ach_sold_world", espectro: "ach_halloween" },
	hat: { corona: "win", fiesta: "ach_company_birthday", sheriff: "ach_last_unionist", duende: "ach_st_patrick", conejo: "ach_easter" },
	mood: { codicioso: "ach_luck", herido: "ach_one_hp", triste: "ach_fired_by_boss", empanado: "ach_no_defense", traumatizado: "ach_failed_mass_attack" },
};

/** Marcos que se ganan al llegar a un nivel. La lista que manda es BY_LEVEL, en CharacterLook.php */
const LEVELS: { [P in Piece]?: Partial<Record<CharacterLook[P], number>> } = {
	frame: { fragil: 6, clip: 11, material: 16, fajo: 21, aro: 26, torre: 31, regleta: 36, caja: 41, paracaidas: 46, oleo: 50 },
};

/** Piezas que se compran con monedas y su precio. La lista que manda es COINS, en CharacterLook.php */
const COINS: { [P in Piece]?: Partial<Record<CharacterLook[P], number>> } = {
	outfit: { polo: 150, remangada: 150, rombos: 400, acolchado: 400, cuelloalto: 400, diplomatico: 700, esmoquin: 700, pieles: 1200, batin: 1200 },
	glasses: { ojos: 150, pepino: 150, vr: 700 },
	backdrop: { playa: 400, gatito: 400, croma: 700, servidores: 700 },
};

/** Lo que cuesta una pieza, o undefined si no se vende */
export const priceOf = (piece: Piece, value: string) => (COINS[piece] as Record<string, number> | undefined)?.[value];

export interface ShopItem {
	piece: Piece;
	value: string;
	price: number;
}

/** Todo lo que vende la tienda */
export const FOR_SALE: ShopItem[] = (Object.entries(COINS) as [Piece, Record<string, number>][]).flatMap(([piece, options]) =>
	Object.entries(options).map(([value, price]) => ({ piece, value, price })),
);

/** Nivel que abre una pieza, o undefined si no va por nivel */
export const levelOf = (piece: Piece, value: string) => (LEVELS[piece] as Record<string, number> | undefined)?.[value];

/** Marcos que se ganan al pasar de un nivel a otro */
export const levelFrames = (from: number, to: number) =>
	(Object.entries(LEVELS.frame ?? {}) as [CharacterLook["frame"], number][])
		.filter(([, level]) => level > from && level <= to)
		.map(([value, level]) => ({ value, level, label: PIECES.frame[value] }));

/** Logro que abre una pieza, o undefined si no va por logro */
export const lockOf = (piece: Piece, value: string) => (LOCKS[piece] as Record<string, string> | undefined)?.[value];

/** Si se puede llevar: las libres siempre; las demás, cuando están entre las ganadas o compradas («hat.corona») */
export const canWear = (piece: Piece, value: string, unlocked: readonly string[] = []) =>
	(!lockOf(piece, value) && !levelOf(piece, value) && !priceOf(piece, value)) || unlocked.includes(`${piece}.${value}`);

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
	frame: "base",
	backdrop: "liso",
};

/** Lo que enseña la miniatura de una opción, sin complementos que tapen lo que se elige */
export function previewLook(look: CharacterLook, piece: Piece, value: string): CharacterLook {
	const hidesGlasses = piece === "facial" || piece === "head" || piece === "mood" || (piece === "hair" && (look.glasses === "pasamontanas" || look.glasses === "espectro"));
	return {
		...look,
		mood: "neutral",
		hat: "nada",
		glasses: hidesGlasses ? "nada" : look.glasses,
		// La barba larga llega al pecho y taparía la ropa
		facial: piece === "outfit" ? "nada" : look.facial,
		[piece]: value,
	};
}

/** Deja pasar solo piezas que existen; lo que falte o no se conozca vuelve a lo básico */
export function toLook(value: unknown): CharacterLook {
	const look = (value && typeof value === "object" ? value : {}) as Record<string, string>;
	return Object.fromEntries(
		PIECE_KEYS.map((piece) => [piece, Object.hasOwn(PIECES[piece], look[piece]) || (piece === "skin" && isSteel(look.skin)) ? look[piece] : DEFAULT_LOOK[piece]]),
	) as CharacterLook;
}

/** Peinados que salen al azar con cada género. A mano se puede elegir cualquiera */
const RANDOM_HAIR: Record<CharacterLook["gender"], CharacterLook["hair"][]> = {
	hombre: ["corto", "pompadour", "rizado", "calva", "afro"],
	mujer: ["larga", "rizos", "monos", "coleta", "trenzas"],
};

/**
 * Un personaje al azar, gesto incluido salvo que se pida uno fijo; los complementos salen menos
 * para no recargarlo. El marco y el fondo salen básicos: no son del personaje. El pelo va con el género, las mujeres salen sin vello, y las piezas especiales solo si están desbloqueadas.
 */
export function randomLook(mood?: CharacterLook["mood"], unlocked: readonly string[] = []): CharacterLook {
	const pick = (piece: Piece) => {
		const options = optionsOf(piece).filter((value) => canWear(piece, value, unlocked));
		const optional = piece === "facial" || piece === "glasses" || piece === "hat";
		return optional && Math.random() < 0.4 ? "nada" : options[Math.floor(Math.random() * options.length)];
	};
	const look = toLook({ ...Object.fromEntries(PIECE_KEYS.map((piece) => [piece, pick(piece)])), ...(mood && { mood }), frame: DEFAULT_LOOK.frame, backdrop: DEFAULT_LOOK.backdrop });
	const hairs = RANDOM_HAIR[look.gender];
	const hair = hairs[Math.floor(Math.random() * hairs.length)];
	return { ...look, hair, facial: look.gender === "mujer" ? "nada" : look.facial };
}

export const sameLook = (a: CharacterLook, b: CharacterLook) => PIECE_KEYS.every((piece) => a[piece] === b[piece]);

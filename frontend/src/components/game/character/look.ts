// src/components/game/character/look.ts
// Un personaje es una lista de piezas. Para añadir una pieza nueva: dibújala en
// parts.tsx y aparecerá aquí sola. Cuando los jugadores puedan personalizarse,
// lo único que hay que guardar es un CharacterLook.

import type { BROWS, EXTRAS, EYES, FACIAL, GLASSES, HAIR, HEADS, MOUTHS, NOSES, OUTFITS } from "./parts";

export interface CharacterLook {
	skin: string;
	head: keyof typeof HEADS;
	hair: keyof typeof HAIR;
	hairColor: string;
	eyes: keyof typeof EYES;
	brows: keyof typeof BROWS;
	nose: keyof typeof NOSES;
	mouth: keyof typeof MOUTHS;
	facial: keyof typeof FACIAL;
	glasses: keyof typeof GLASSES;
	outfit: keyof typeof OUTFITS;
	outfitColor: string;
	/** Corbata, cuello o cordones, según la ropa */
	accentColor: string;
	extra: keyof typeof EXTRAS;
}

/** Plantillas de partida: hay más que jugadores (6), así nunca se repiten en una mesa */
export const TEMPLATES: CharacterLook[] = [
	{ skin: "#d99a86", head: "square", hair: "short", hairColor: "#17130f", eyes: "bulging", brows: "tilted", nose: "hook", mouth: "teeth", facial: "none", glasses: "none", outfit: "suit", outfitColor: "#7a2f3a", accentColor: "#a98bb0", extra: "none" },
	{ skin: "#cdb56a", head: "chin", hair: "spiky", hairColor: "#5b3a22", eyes: "uneven", brows: "angry", nose: "hook", mouth: "gap", facial: "stubble", glasses: "none", outfit: "suit", outfitColor: "#33405e", accentColor: "#c8281f", extra: "pen" },
	{ skin: "#a98bb0", head: "square", hair: "long", hairColor: "#b3421f", eyes: "bulging", brows: "worried", nose: "flat", mouth: "teeth", facial: "none", glasses: "none", outfit: "turtleneck", outfitColor: "#b2873a", accentColor: "#8c6622", extra: "earring" },
	{ skin: "#86a69c", head: "long", hair: "side", hairColor: "#17130f", eyes: "tired", brows: "worried", nose: "long", mouth: "crooked", facial: "moustache", glasses: "none", outfit: "vest", outfitColor: "#a5402c", accentColor: "#33405e", extra: "none" },
	{ skin: "#d08a5a", head: "square", hair: "bowl", hairColor: "#e6d6a4", eyes: "bulging", brows: "none", nose: "hook", mouth: "teeth", facial: "none", glasses: "square", outfit: "hoodie", outfitColor: "#2f6b63", accentColor: "#f3ead6", extra: "none" },
	{ skin: "#c9786c", head: "wide", hair: "bald", hairColor: "#4a3a30", eyes: "squint", brows: "angry", nose: "round", mouth: "gap", facial: "beard", glasses: "none", outfit: "shirt", outfitColor: "#f3ead6", accentColor: "#2b4a78", extra: "none" },
	{ skin: "#8a5a3c", head: "chin", hair: "curly", hairColor: "#1c1512", eyes: "bulging", brows: "flat", nose: "round", mouth: "smile", facial: "none", glasses: "round", outfit: "turtleneck", outfitColor: "#6a4c86", accentColor: "#4d3565", extra: "earring" },
	{ skin: "#e3b592", head: "pear", hair: "bun", hairColor: "#8d8d88", eyes: "tired", brows: "flat", nose: "long", mouth: "serious", facial: "none", glasses: "square", outfit: "vest", outfitColor: "#5c7a3f", accentColor: "#c8281f", extra: "pen" },
	{ skin: "#7f9dbb", head: "long", hair: "quiff", hairColor: "#101a2c", eyes: "uneven", brows: "tilted", nose: "flat", mouth: "smile", facial: "goatee", glasses: "none", outfit: "suit", outfitColor: "#4b4b50", accentColor: "#ffd935", extra: "headset" },
	{ skin: "#b9774f", head: "pear", hair: "fringe", hairColor: "#2a1a3c", eyes: "squint", brows: "none", nose: "hook", mouth: "crooked", facial: "none", glasses: "shades", outfit: "hoodie", outfitColor: "#c0562c", accentColor: "#ffd935", extra: "note" },
];

const hash = (text: string) => {
	let h = 7;
	for (const char of text) h = (h * 31 + char.charCodeAt(0)) >>> 0;
	return h;
};

/**
 * Reparte las plantillas entre los jugadores de una mesa. Solo depende de los ids,
 * así que todos ven a cada uno con la misma cara, y nadie repite.
 */
export function assignLooks(ids: string[]): Record<string, CharacterLook> {
	const taken = new Set<number>();
	const looks: Record<string, CharacterLook> = {};
	for (const id of [...ids].map(String).sort()) {
		let i = hash(id) % TEMPLATES.length;
		while (taken.has(i) && taken.size < TEMPLATES.length) i = (i + 1) % TEMPLATES.length;
		taken.add(i);
		looks[id] = TEMPLATES[i];
	}
	return looks;
}

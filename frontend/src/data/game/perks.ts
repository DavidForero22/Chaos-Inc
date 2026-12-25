interface PerkInfo {
	icon: string;
	image: string;
	title: string;
	/** Carta de la que sale: de ella toma el nombre */
	cardType: number;
	lore: string;
}

export const PERKS_DICTIONARY: Record<string, PerkInfo> = {
	has_shield: {
		icon: "🛡️",
		image: "/cards/shield.png",
		title: "El siguiente ataque será bloqueado",
		cardType: 5,
		lore: '"¡Escudo para siempre, me rebota todo!"',
	},
	has_distance: {
		icon: "💻",
		image: "/cards/distance.png",
		title: "Los demás te ven a +1 de alcance",
		cardType: 11,
		lore: 'Llevas 3 horas jugando y el único "trabajo" que has hecho es avisar por el chat de la empresa que estás en línea.',
	},
	has_storage: {
		icon: "🎒",
		image: "/cards/storage.png",
		title: "Límite de cartas en mano +1",
		cardType: 13,
		lore: '"¡Mirad qué pedazo riñonera me he traído! Son las bragas de mi mujer."',
	},
	has_luck: {
		icon: "🍀",
		image: "/cards/luck.png",
		title: "50% de tomar una carta extra al inicio del turno.",
		cardType: 14,
		lore: "Es la 10.ª rifa de la oficina que has ganado este año.",
	},
	has_potato_launcher: {
		icon: "💣",
		image: "/cards/potato_launcher.png",
		title: "Permite usar el ataque básico más de una vez a 1 de distancia.",
		cardType: 16,
		lore: "Artillería pesada: un prototipo secreto que devoraba el 70% de los ingresos mensuales de la empresa. Las patatas que usa de munición son extremadamente peligrosas.",
	},
};

/** El Catalejo se apila, así que su título e icono dependen de cuántos lleves */
export const VISION_PERK = {
	image: "/cards/vision.png",
	cardType: 10,
	lore: "Ahh, por eso les llaman piratas informáticos...",
};

// src/components/character/views.ts
// Qué trozo del personaje se ve en cada sitio (el viewBox de su dibujo).

export const VIEWS = {
	/** Cuerpo entero */
	full: "4 -22 292 430",
	/** Sentado a la mesa: de los hombros para abajo lo tapa su cartel */
	table: "-16 36 332 352",
	/** Asomado a la ventana de una sala: todos a la misma escala, gorro incluido */
	window: "18 46 264 272",
	/** Miniaturas del editor: con sitio para cualquier gorro, y solo la ropa */
	hat: "32 -20 236 296",
	outfit: "80 262 140 102",
};

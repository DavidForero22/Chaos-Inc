// src/config/roles.ts

import type { MyData } from "../../types/live-game.ts";

export type DisplayRole = MyData["role"];
export type DisplayableRole = Exclude<DisplayRole, "hidden">;

/**
 * Traduccion de las claves de los roles
 */
export const ROLE_LABELS: Record<DisplayableRole, string> = {
	boss: "Jefe",
	secretary: "Secretario",
	intern: "Becaria",
	union: "Sindicato",
};

export const ROLE_CONFIG: Record<
	DisplayableRole,
	{
		label: string;
		color: string;
		image: string;
		/** Cómo se gana, en una frase */
		goal: string;
		/** El mismo objetivo, contado con su historia */
		objective: string;
		unlockHint: string;
	}
> = {
	boss: {
		label: ROLE_LABELS.boss,
		color: "text-yellow-400",
		image: "/roles/role_reveal_boss.webp",
		goal: "Elimina al Sindicato y a la Becaria.",
		objective:
			"Meses de explotación y maltrato laboral han cultivado sus frutos: tienes al sindicato de trabajadores pidiendo tu cabeza en bandeja. Acaba con el sindicato y evita que la becaria sea la última en pie. La becaria podría fingir ser tu secretario para traicionarte.",
		unlockHint: "Comienza una partida jugando como Jefe",
	},
	secretary: {
		label: ROLE_LABELS.secretary,
		color: "text-blue-400",
		image: "/roles/role_reveal_secretary.webp",
		goal: "Protege al Jefe: si él gana, tú ganas.",
		objective:
			"Eres la mano derecha de la dirección. El sindicato busca acabar con el jefe y la becaria quiere ser la última en pie; debes evitar ambas situaciones. Si cae el jefe, tú también caes. La becaria intentará hacerse pasar por tu rol, ten cuidado.",
		unlockHint: "Comienza una partida jugando como Secretario",
	},
	intern: {
		label: ROLE_LABELS.intern,
		color: "text-green-400",
		image: "/roles/role_reveal_intern.webp",
		goal: "Sé la última en pie.",
		objective:
			"Has decidido adueñarte de la empresa por la fuerza para dejar de cobrar menos del salario mínimo. Para ello, tendrás que ser el último jugador en pie. Acaba con el sindicato y finge ser el secretario para ganarte la confianza del jefe.",
		unlockHint: "Comienza una partida jugando como Becaria",
	},
	union: {
		label: ROLE_LABELS.union,
		color: "text-red-400",
		image: "/roles/role_reveal_union.webp",
		goal: "Elimina al Jefe.",
		objective:
			"El sistema está corrupto y tú eres la cura. Coordina con tus compañeros para acabar con el jefe y su horripilante empresa. El secretario y la becaria intentarán pararos los pies, no tengáis piedad.",
		unlockHint: "Comienza una partida jugando como Sindicato",
	},
};

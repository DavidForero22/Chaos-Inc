// src/data/achievements.ts

export interface Achievement {
	id: string;
	title: string;
	technicalDescription: string;
	lore: string;
	image: string;
	active: boolean;
}

export interface UnactiveAchievement {
	title: string;
	technicalDescription: string;
	image: string;
}

export const ACHIEVEMENTS: Achievement[] = [
	{
		id: "ach_win_intern",
		title: "El Lobo de Chaos Resources",
		technicalDescription: "Gana una partida como Becaria.",
		lore: "Ya no tendrás que revisar cada dia si te han puesto pegamento ultra fuerte en tu taza de café.",
		image: "/achievements/ach_1.jpg",
		active: true,
	},
	{
		id: "ach_win_secretary",
		title: "Lamebotas Profesional",
		technicalDescription: "Gana una partida como Secretario.",
		lore: "Ser la mascota del profesor no te hacía mejor estudiante en la escuela, que lo sepas.",
		image: "/achievements/ach_2.jpg",
		active: true,
	},
	{
		id: "ach_win_boss",
		title: "Jefazo del Año",
		technicalDescription: "Gana una partida como Jefe.",
		lore: "¿Evasión de impuestos, jornadas de 14 horas, maltrato laboral? No pienso hablar sin mi abogado.",
		image: "/achievements/ach_3.jpg",
		active: true,
	},
	{
		id: "ach_win_unionist",
		title: "Abajo con el Trabajo",
		technicalDescription: "Gana una partida como Sindicalista.",
		lore: "Casualmente a nadie le parecia buena idea hacer una huelga japonesa. Se nota la cultura española...",
		image: "/achievements/ach_4.jpg",
		active: true,
	},
	{
		id: "ach_last_unionist",
		title: "Solo ante el Peligro",
		technicalDescription:
			"Gana siendo el último Sindicalista vivo en una partida de 6 jugadores.",
		lore: "Tus compañeros renunciaron en la batalla por el convenio, pero tú te quedaste hasta el final como un héroe.",
		image: "/achievements/ach_5.jpg",
		active: true,
	},
	{
		id: "ach_inherited_boss",
		title: "Heredero del Poder",
		technicalDescription:
			"Gana una partida habiendo sido ascendido a Jefe Heredado.",
		lore: "Finalmente podrás enchufar a tus primos en la empresa, la tía Juana ya estaba empezando a insistir demasiado.",
		image: "/achievements/ach_6.jpg",
		active: true,
	},
	{
		id: "ach_no_passives",
		title: "Sin Bolsillos",
		technicalDescription:
			"Gana una partida sin haber equipado ninguna habilidad pasiva.",
		lore: "Las pasivas están sobrevaloradas, no necesitas mas que habilidad y mentalidad de tiburon.",
		image: "/achievements/ach_7.jpg",
		active: true,
	},
	{
		id: "ach_luck",
		title: "Suerte del Principiante",
		technicalDescription:
			"Roba una carta extra con la pasiva 'Suerte' 3 rondas seguidas.",
		lore: "Los astros se han alineado y en vez de tocarte la lotería, te ha tocado un logro en un juego web. ¡No te pongas triste!",
		image: "/achievements/ach_8_sketch.jpg",
		active: true,
	},
	{
		id: "ach_no_defense",
		title: "Pecho de Hierro",
		technicalDescription:
			"Gana una partida sin haber esquivado o bloqueado ningún ataque.",
		lore: "Despues de tantos años en el gimnasio, que te lancen un microondas ya ni te afecta.",
		image: "/achievements/ach_9_sketch.jpg",
		active: true,
	},
	{
		id: "ach_one_hp",
		title: "Invencible",
		technicalDescription:
			"Gana una partida teniendo el estrés casi al máximo.",
		lore: "Tienes el ojo del tigre o simplemente mucha suerte.",
		image: "/achievements/ach_10_sketch.jpg",
		active: true,
	},
	{
		id: "ach_triple_kill",
		title: "Cazador Fiscal",
		technicalDescription: "Elimina a 3 jugadores en una misma partida.",
		lore: "Los abogados y empleados de Hacienda te miran con temor.",
		image: "/achievements/provisional/ach_triple_kill.svg",
		active: true,
	},
	{
		id: "ach_failed_mass_attack",
		title: "Desgraciado Mal-pagado",
		technicalDescription:
			"Lanza un ataque masivo en una partida de 6 personas y que todos lo esquiven o bloqueen.",
		lore: "La verdad... No se qué decirte, tienes una suerte horrible.",
		image: "/achievements/provisional/ach_failed_mass_attack.svg",
		active: true,
	},
	{
		id: "ach_play_10",
		title: "Empleado en Prácticas",
		technicalDescription: "Juega 10 partidas.",
		lore: "Parece que le estás cogiendo el gusto a esta empresa.",
		image: "/achievements/provisional/ach_play_10.svg",
		active: true,
	},
	{
		id: "ach_play_25",
		title: "Empleado Indefinido",
		technicalDescription: "Juega 25 partidas.",
		lore: "Ya te has aprendido de memoria las plantas en las que el baño está averiado.",
		image: "/achievements/provisional/ach_play_25.svg",
		active: true,
	},
	{
		id: "ach_open_bar",
		title: "Barra Libre",
		technicalDescription:
			"Cura a 4 o más jugadores heridos con un solo Viernes de Cañas.",
		lore: "Invita la empresa. Se descontará de tu nómina.",
		image: "/achievements/provisional/ach_open_bar.svg",
		active: true,
	},
	{
		id: "ach_employee_manual",
		title: "Se Leyó el Manual",
		technicalDescription:
			"Juega al menos una vez todas las cartas, sumando tus partidas.",
		lore: "Un poco de esto, un poquito de aquello...",
		image: "/achievements/provisional/ach_employee_manual.svg",
		active: true,
	},
	{
		id: "ach_ghost_hours",
		title: "Venganza desde el Más Allá",
		technicalDescription:
			"Gana estando eliminado, habiendo eliminado antes a alguien.",
		lore: "Ni muerto te libras de cerrar el trimestre.",
		image: "/achievements/provisional/ach_ghost_hours.svg",
		active: true,
	},
	{
		id: "ach_grudge",
		title: "Rencor Laboral",
		technicalDescription:
			"Elimina al primer jugador que te causó estrés.",
		lore: "Han pasado siete rondas. No lo has olvidado.",
		image: "/achievements/provisional/ach_grudge.svg",
		active: true,
	},
	{
		id: "ach_bodyguard",
		title: "Lamebotas con Dientes",
		technicalDescription:
			"Cura 99 puntos de vida en total a Jefes siendo Secretario.",
		lore: "Nadie toca a tu jefe. Ese privilegio te lo reservas.",
		image: "/achievements/provisional/ach_bodyguard.svg",
		active: true,
	},
	{
		id: "ach_own_stapler",
		title: "Con tu Propia Grapadora",
		technicalDescription:
			"Roba un Ataque con Robo y causa estrés con él a su antiguo dueño.",
		lore: "Tenía su nombre escrito con rotulador.",
		image: "/achievements/provisional/ach_own_stapler.svg",
		active: true,
	},
	{
		id: "ach_empty_desk",
		title: "Política de Mesas Limpias",
		technicalDescription:
			"En un mismo turno, deja sin cartas a 2 rivales con Robo, Monos Locos o Sabotaje.",
		lore: "Auditoría superada: no les queda ni un clip.",
		image: "/achievements/provisional/ach_empty_desk.svg",
		active: true,
	},
	{
		id: "ach_dodge_master",
		title: "Eso No es de mi Departamento",
		technicalDescription:
			"Esquiva 3 ataques en un mismo turno.",
		lore: "Has perfeccionado el arte de levantarte justo cuando llega el marrón.",
		image: "/achievements/provisional/ach_dodge_master.svg",
		active: true,
	},
	{
		id: "ach_collective_agreement",
		title: "Convenio Colectivo",
		technicalDescription:
			"Gana como Sindicalista en una mesa de 6 con los tres Sindicalistas vivos y conectados.",
		lore: "Entraron juntos, salieron juntos y pidieron juntos el día libre.",
		image: "/achievements/provisional/ach_collective_agreement.svg",
		active: true,
	},
	{
		id: "ach_bathroom_layoff",
		title: "Finiquito en el Retrete",
		technicalDescription:
			"Haz que un rival pierda el turno por tu Laxante y elimínalo antes de que vuelva a jugar.",
		lore: "La carta de despido se la pasaste por debajo de la puerta.",
		image: "/achievements/provisional/ach_bathroom_layoff.svg",
		active: true,
	},
	{
		id: "ach_burnout_back",
		title: "Alta Voluntaria",
		technicalDescription:
			"Quédate con 1 punto de vida y gana la partida terminando con 3 o más.",
		lore: "El médico dijo reposo. Tú dijiste té.",
		image: "/achievements/provisional/ach_burnout_back.svg",
		active: true,
	},
	{
		id: "ach_clean_hands",
		title: "Con las Manos Limpias",
		technicalDescription:
			"Gana como Becaria dando el golpe final al Jefe y sin haber eliminado a nadie más.",
		lore: "Tú solo traías los cafés. Hasta que dejaste de traerlos.",
		image: "/achievements/provisional/ach_clean_hands.svg",
		active: true,
	},
	{
		id: "ach_boss_instinct",
		title: "A los Pelotas no se les Toca",
		technicalDescription:
			"Gana como Jefe, en una mesa de 4 o más, sin haber causado estrés al Secretario.",
		lore: "Reconoces a tu pelota por el olor.",
		image: "/achievements/provisional/ach_boss_instinct.svg",
		active: true,
	},
	{
		id: "ach_middle_manager",
		title: "Mando Intermedio",
		technicalDescription:
			"Gana sin causar estrés a nadie, habiendo jugado al menos 4 cartas de Robo, Laxante, Sabotaje o Recorte.",
		lore: "No has hecho nada y aun así te han felicitado.",
		image: "/achievements/provisional/ach_middle_manager.svg",
		active: true,
	},
	{
		id: "ach_group_raid",
		title: "Dos Expedientes, un Sello",
		technicalDescription:
			"Elimina a 2 jugadores con una sola Inspección Sorpresa.",
		lore: "Eficiencia administrativa en estado puro.",
		image: "/achievements/provisional/ach_group_raid.svg",
		active: true,
	},
	{
		id: "ach_advance_booking",
		title: "Reserva Anticipada",
		technicalDescription:
			"Haz que un mismo rival pierda dos turnos en una partida con tus Laxantes.",
		lore: "La primera fue casualidad. La segunda llevaba tu firma.",
		image: "/achievements/provisional/ach_advance_booking.svg",
		active: true,
	},
];

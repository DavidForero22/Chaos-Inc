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
		image: "/achievements/ach_1.webp",
		active: true,
	},
	{
		id: "ach_win_secretary",
		title: "Lamebotas Profesional",
		technicalDescription: "Gana una partida como Secretario.",
		lore: "Ser la mascota del profesor no te hacía mejor estudiante en la escuela, que lo sepas.",
		image: "/achievements/ach_2.webp",
		active: true,
	},
	{
		id: "ach_win_boss",
		title: "Jefazo del Año",
		technicalDescription: "Gana una partida como Jefe.",
		lore: "¿Evasión de impuestos, jornadas de 14 horas, maltrato laboral? No pienso hablar sin mi abogado.",
		image: "/achievements/ach_3.webp",
		active: true,
	},
	{
		id: "ach_win_unionist",
		title: "Abajo con el Trabajo",
		technicalDescription: "Gana una partida como Sindicalista.",
		lore: "Casualmente a nadie le parecia buena idea hacer una huelga japonesa. Se nota la cultura española...",
		image: "/achievements/ach_4.webp",
		active: true,
	},
	{
		id: "ach_last_unionist",
		title: "Solo ante el Peligro",
		technicalDescription:
			"Gana siendo el último Sindicalista vivo en una partida de 6 jugadores.",
		lore: "Tus compañeros renunciaron en la batalla por el convenio, pero tú te quedaste hasta el final como un héroe.",
		image: "/achievements/ach_5.webp",
		active: true,
	},
	{
		id: "ach_inherited_boss",
		title: "Heredero del Poder",
		technicalDescription:
			"Gana una partida habiendo sido ascendido a Jefe Heredado.",
		lore: "Finalmente podrás enchufar a tus primos en la empresa, la tía Juana ya estaba empezando a insistir demasiado.",
		image: "/achievements/ach_6.webp",
		active: true,
	},
	{
		id: "ach_no_passives",
		title: "Sin Bolsillos",
		technicalDescription:
			"Gana una partida sin haber equipado ninguna habilidad pasiva.",
		lore: "Las pasivas están sobrevaloradas, no necesitas mas que habilidad y mentalidad de tiburon.",
		image: "/achievements/ach_7.webp",
		active: true,
	},
	{
		id: "ach_luck",
		title: "Suerte del Principiante",
		technicalDescription:
			"Roba una carta extra con la pasiva 'Suerte' 3 rondas seguidas.",
		lore: "Los astros se han alineado y en vez de tocarte la lotería, te ha tocado un logro en un juego web. ¡No te pongas triste!",
		image: "/achievements/ach_8_sketch.webp",
		active: true,
	},
	{
		id: "ach_no_defense",
		title: "Pecho de Hierro",
		technicalDescription:
			"Gana una partida sin haber esquivado o bloqueado ningún ataque.",
		lore: "Despues de tantos años en el gimnasio, que te lancen un microondas ya ni te afecta.",
		image: "/achievements/ach_9_sketch.webp",
		active: true,
	},
	{
		id: "ach_one_hp",
		title: "Invencible",
		technicalDescription:
			"Gana una partida teniendo el estrés casi al máximo.",
		lore: "Tienes el ojo del tigre o simplemente mucha suerte.",
		image: "/achievements/ach_10_sketch.webp",
		active: true,
	},
	{
		id: "ach_triple_kill",
		title: "BIG SHOT",
		technicalDescription: "Elimina a 3 jugadores en una misma partida.",
		lore: "¡¡¡¡MIRA CÓMO VUELO, MADRE!!!!",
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
		id: "ach_play_42",
		title: "La Respuesta",
		technicalDescription: "Juega 42 partidas.",
		lore: "Es la respuesta a la vida, el universo y todo lo demás. La pregunta la tenía Recursos Humanos y la ha perdido.",
		image: "/achievements/provisional/ach_play_42.svg",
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
		id: "ach_library_rat",
		title: "Ratón de Biblioteca",
		technicalDescription:
			"Descubre todas las cartas: tenlas en la mano al menos una vez.",
		lore: "Ya no te queda nada por leer. Sal a tocar el césped: es verde, está fuera y no da logros.",
		image: "/achievements/provisional/ach_library_rat.svg",
		active: true,
	},
	{
		id: "ach_ghost_hours",
		title: "Despido Improcedente",
		technicalDescription:
			"Gana estando eliminado, habiendo eliminado antes a alguien.",
		lore: "Hoy me han despedido. O quizá ayer. No lo sé.",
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
		id: "ach_company_birthday",
		title: "Aniversario de la Empresa",
		technicalDescription:
			"Conéctate el 19 de febrero, el cumpleaños de Chaos Resources.",
		lore: "El 19 de febrero de 2026 alguien subió el primer archivo. La tarta te la descuentan de la nómina.",
		image: "/achievements/provisional/ach_company_birthday.svg",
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
		id: "ach_no_confidence",
		title: "Moción de Censura",
		technicalDescription: "Da el golpe final al Jefe siendo Sindicalista.",
		lore: "¡Váyase, señor Oswaldo! ¡Váyase! ¡¡Chorizo!!",
		image: "/achievements/provisional/ach_no_confidence.svg",
		active: true,
	},
	{
		id: "ach_collective_agreement",
		title: "Rebelión en la empresa",
		technicalDescription:
			"Gana como Sindicalista en una mesa de 6 con los tres Sindicalistas vivos y conectados.",
		lore: "Todos los empleados son iguales, pero algunos son más iguales que otros.",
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
		title: "Una de los Nuestros",
		technicalDescription:
			"Gana como Becaria dando el golpe final al Jefe y sin haber eliminado a nadie más.",
		lore: "¡Podría ser cualquiera de nosotros! ¡Podrías ser tú! ¡Podría ser yo! Incluso podría ser...",
		image: "/achievements/provisional/ach_clean_hands.svg",
		active: true,
	},
	{
		id: "ach_fired_by_boss",
		title: "Así Me lo Pagas",
		technicalDescription: "Que el Jefe te elimine siendo Secretario.",
		lore: "Le llevabas el café, la agenda y las culpas. Al menos ha firmado él mismo tu despido.",
		image: "/achievements/provisional/ach_fired_by_boss.svg",
		active: true,
	},
	{
		id: "ach_sold_world",
		title: "El Hombre que Vendió al Mundo",
		technicalDescription:
			"Gana como Jefe habiendo eliminado a tu propio Secretario.",
		lore: "Yo soy tú, y tú eres yo. ⁠ Llévate eso contigo, vayas donde vayas.",
		image: "/achievements/provisional/ach_sold_world.svg",
		active: true,
	},
	{
		id: "ach_middle_manager",
		title: "Consecuencias imprevistas",
		technicalDescription:
			"Gana sin causar estrés a nadie, habiendo jugado al menos 4 cartas de Robo, Laxante, Sabotaje o Recorte.",
		lore: "El empleado adecuado en la oficina equivocada puede marcar la diferencia en la empresa.",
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
		id: "ach_cake_lie",
		title: "¡El pastel es una mentira!",
		technicalDescription:
			"Juega Viernes de Cañas y después Inspección Sorpresa en el mismo turno.",
		lore: "Prometieron cena de empresa. ¡Solo querían notificarnos recortes de personal presencialmente!",
		image: "/achievements/provisional/ach_cake_lie.svg",
		active: true,
	},
	{
		id: "ach_friend_fire",
		title: "¿Tú También, Bruto?",
		technicalDescription: "Elimina a alguien de tu lista de amigos.",
		lore: "Eran amigos. Compartían tupper. Y el quince de marzo, también el puñal.",
		image: "/achievements/provisional/ach_friend_fire.svg",
		active: true,
	},
	{
		id: "ach_untouchable",
		title: "Los Intocables de Recursos Humanos",
		technicalDescription: "Gana sin recibir ni un punto de estrés.",
		lore: "Ni una grapadora, ni una patata, ni un correo a las 19:59. Sospechoso.",
		image: "/achievements/provisional/ach_untouchable.svg",
		active: true,
	},
	{
		id: "ach_win_streak",
		title: "Tres en Raya",
		technicalDescription: "Gana 3 partidas seguidas.",
		lore: "Hay una esponja que lleva veintiséis meses seguidos en la pared de su hamburguesería. Tú vas por tres.",
		image: "/achievements/provisional/ach_win_streak.svg",
		active: true,
	},
	{
		id: "ach_comeback",
		title: "Un Asalto Más",
		technicalDescription: "Gana una partida después de perder 3 seguidas.",
		lore: "Rocky también perdió la primera película. Y míralo: cinco más y unas escaleras con su nombre.",
		image: "/achievements/provisional/ach_comeback.svg",
		active: true,
	},
	{
		id: "ach_level_7",
		title: "Licencia para Despedir",
		technicalDescription: "Llega al nivel 7.",
		lore: "Nivel cero, cero, siete. El café, agitado, no removido.",
		image: "/achievements/provisional/ach_level_7.svg",
		active: true,
	},
	{
		id: "ach_five_friends",
		title: "Hola, Don José",
		technicalDescription: "Ten 5 amigos.",
		lore: "¿Pasó usted ya por contabilidad? Por contabilidad ya pasó.",
		image: "/achievements/provisional/ach_five_friends.svg",
		active: true,
	},
	{
		id: "ach_three_pieces",
		title: "El Diablo Viste de Oficina",
		technicalDescription: "Guarda un personaje con 3 piezas de las de fondo morado.",
		lore: "Ese azul de tu corbata no es azul. Es el que quedaba en el armario de objetos perdidos.",
		image: "/achievements/provisional/ach_three_pieces.svg",
		active: true,
	},
	{
		id: "ach_secret_room",
		title: "Creado por…",
		technicalDescription: "Encuentra la habitación secreta de la web.",
		lore: "En 1979 un programador escondió su nombre tras un punto gris porque la empresa no quería firmarlo. Aquí también hay un punto.",
		image: "/achievements/provisional/ach_secret_room.svg",
		active: true,
	},
	{
		id: "ach_lunar_new_year",
		title: "En Números Rojos",
		technicalDescription: "Entra en la web durante el Año Nuevo Chino.",
		lore: "Un sobre rojo trae suerte. Uno blanco, de Recursos Humanos, no.",
		image: "/achievements/provisional/ach_lunar_new_year.svg",
		active: true,
	},
	{
		id: "ach_st_patrick",
		title: "La Olla de Oro",
		technicalDescription: "Entra en la web durante San Patricio.",
		lore: "Hay una olla de oro al final del arcoíris. Contabilidad ya la ha apuntado como gasto.",
		image: "/achievements/provisional/ach_st_patrick.svg",
		active: true,
	},
	{
		id: "ach_easter",
		title: "Sigue al Conejo Blanco",
		technicalDescription: "Entra en la web durante la Pascua.",
		lore: "Con la pastilla azul, mañana es lunes. Con la roja también, pero lo sabes.",
		image: "/achievements/provisional/ach_easter.svg",
		active: true,
	},
	{
		id: "ach_halloween",
		title: "Truco o Contrato",
		technicalDescription: "Entra en la web durante Halloween.",
		lore: "El truco es que era temporal.",
		image: "/achievements/provisional/ach_halloween.svg",
		active: true,
	},
	{
		id: "ach_christmas",
		title: "Qué Bello Es Currar",
		technicalDescription: "Entra en la web durante la Navidad.",
		lore: "Cada vez que suena una campana, renuevan a un becario. Llevamos un mes sin oír nada.",
		image: "/achievements/provisional/ach_christmas.svg",
		active: true,
	},
];

// src/data/app/pages.ts
// Todas las direcciones de la web: su título, lo que se ve en buscadores y al compartir el enlace.
// Al compilar (scripts/prerender.ts) salen de aquí el HTML de cada página, el sitemap, robots.txt y las
// rutas que conoce Nginx: una ruta de App.tsx que falte en esta lista detiene la compilación.

export interface PageInfo {
	/** Ruta tal como está en App.tsx */
	path: string;
	/** Nombre de la página: pestaña y zona principal para lectores de pantalla */
	name: string;
	/** Título completo, si no es «nombre - Chaos Resources» */
	title?: string;
	description?: string;
	/** Puede salir en buscadores */
	index?: boolean;
	/** Archivo de la página (en src/pages), para adelantar su descarga */
	file?: string;
	/** Su texto no cambia: va ya escrito en el HTML */
	prerender?: boolean;
}

export const SITE_NAME = "Chaos Resources";

export const DEFAULT_DESCRIPTION =
	"Una oficina al borde del colapso, un Jefe en el punto de mira y compañeros que mienten. ¿Sobrevivirás?";

export const PAGES: PageInfo[] = [
	{
		path: "/",
		name: "Inicio",
		title: "Chaos Resources: juego de cartas online de roles ocultos",
		description:
			"Juego de cartas online y gratuito para 3 a 6 personas. Roles ocultos, partidas de 15 a 30 minutos y una oficina donde todos mienten. Juega desde el navegador.",
		index: true,
		file: "MainMenuPage.tsx",
		prerender: true,
	},
	{
		path: "/rooms",
		name: "Salas",
		description: "Entra en una sala abierta o crea la tuya, pública o con contraseña, y juega a Chaos Resources con otras 2 a 5 personas.",
		index: true,
		file: "rooms/RoomsPage.tsx",
	},
	{
		path: "/leaderboard",
		name: "Clasificación",
		description: "Los diez jugadores con más experiencia de Chaos Resources, el juego de cartas online de roles ocultos.",
		index: true,
		file: "leaderboard/LeaderboardPage.tsx",
	},
	{
		path: "/how-to-play",
		name: "Cómo jugar",
		description: "Las reglas de Chaos Resources explicadas con ejemplos: roles y objetivos, estrés, alcance, tipos de carta, turnos y el tablero.",
		index: true,
		file: "info/HowToPlayPage.tsx",
		prerender: true,
	},
	{
		path: "/know-more",
		name: "Saber más",
		description: "Cómo nació Chaos Resources, su historial de versiones y los artistas que han dibujado los roles y los logros.",
		index: true,
		file: "info/KnowMorePage.tsx",
		prerender: true,
	},
	{
		path: "/legal",
		name: "Aviso legal",
		description: "Quién está detrás de Chaos Resources, de quién son las ilustraciones y qué hacer si algo vulnera tus derechos.",
		index: true,
		file: "legal/LegalNoticePage.tsx",
		prerender: true,
	},
	{
		path: "/privacy",
		name: "Privacidad y cookies",
		description: "Qué datos guarda Chaos Resources, para qué, durante cuánto tiempo, qué cookies usa y cómo ejercer tus derechos.",
		index: true,
		file: "legal/PrivacyPage.tsx",
		prerender: true,
	},
	{
		path: "/rules",
		name: "Normas de uso",
		description: "Qué está permitido y qué no al jugar a Chaos Resources, y cómo funcionan las denuncias y las sanciones.",
		index: true,
		file: "legal/RulesPage.tsx",
		prerender: true,
	},
	{
		path: "/accessibility",
		name: "Accesibilidad",
		description: "Qué puedes hacer con teclado y lector de pantalla en Chaos Resources, qué puede dar problemas y cómo avisar.",
		index: true,
		file: "legal/AccessibilityPage.tsx",
		prerender: true,
	},

	// Fuera de buscadores
	{
		path: "/rooms/:id",
		name: "Entrando en la sala",
		title: "Te han invitado a una partida - Chaos Resources",
		description: "Entra en la sala y juega desde el navegador, sin instalar nada. Se puede jugar como invitado.",
	},
	{ path: "/game/:id", name: "Partida" },
	{ path: "/profile", name: "Perfil" },
	{ path: "/profile/:userId", name: "Perfil" },
	{ path: "/archivo", name: "Archivo" },
	{ path: "/admin", name: "Administración" },
	{ path: "/pruebas/partida", name: "Banco de pruebas" },
	{ path: "/room-not-found", name: "Sala no encontrada" },
	{ path: "/social-error", name: "Fallo de credenciales" },
	{ path: "/unauthorized", name: "Acceso denegado" },
	{ path: "/user-not-found", name: "Usuario no encontrado" },
	{ path: "/room-full", name: "Sala completa" },
	{ path: "/game-already-started", name: "Partida en curso" },
	{ path: "/already-in-another-room", name: "Ya estás en otra sala" },
];

export const NOT_FOUND: PageInfo = { path: "", name: "Página no encontrada" };

/** «/rooms/:id» como expresión regular: vale para el navegador y para Nginx */
export const pathPattern = (path: string) => `^${path.replace(/:\w+/g, "[^/]+")}$`;

const PATTERNS = PAGES.map((page) => ({ page, pattern: new RegExp(pathPattern(page.path)) }));

export const findPage = (pathname: string) =>
	PATTERNS.find(({ pattern }) => pattern.test(pathname))?.page ?? NOT_FOUND;

export const titleOf = (page: PageInfo) => page.title ?? `${page.name} - ${SITE_NAME}`;

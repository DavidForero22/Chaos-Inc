// src/data/app/pages.ts
// Todas las direcciones de la web: su título, lo que se ve en buscadores y al compartir el enlace.
// Al compilar (scripts/prerender.ts) salen de aquí el HTML de cada página, el sitemap, robots.txt y las
// rutas que conoce Nginx: una ruta de App.tsx que falte en esta lista detiene la compilación.

import { t } from "../../i18n";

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

export const descriptionOf = (page: PageInfo) => page.description ?? t("common:pages.defaultDescription");

export const PAGES: PageInfo[] = [
	{
		path: "/",
		get name() { return t("common:pages.home_name"); },
		get title() { return t("common:pages.home_title"); },
		get description() { return t("common:pages.home_description"); },
		index: true,
		file: "MainMenuPage.tsx",
		prerender: true,
	},
	{
		path: "/rooms",
		get name() { return t("common:pages.rooms_name"); },
		get description() { return t("common:pages.rooms_description"); },
		index: true,
		file: "rooms/RoomsPage.tsx",
	},
	{
		path: "/leaderboard",
		get name() { return t("common:pages.leaderboard_name"); },
		get description() { return t("common:pages.leaderboard_description"); },
		index: true,
		file: "leaderboard/LeaderboardPage.tsx",
	},
	{
		path: "/how-to-play",
		get name() { return t("common:pages.how_to_play_name"); },
		get description() { return t("common:pages.how_to_play_description"); },
		index: true,
		file: "info/HowToPlayPage.tsx",
		prerender: true,
	},
	{
		path: "/know-more",
		get name() { return t("common:pages.know_more_name"); },
		get description() { return t("common:pages.know_more_description"); },
		index: true,
		file: "info/KnowMorePage.tsx",
		prerender: true,
	},
	{
		path: "/legal",
		get name() { return t("common:pages.legal_name"); },
		get description() { return t("common:pages.legal_description"); },
		index: true,
		file: "legal/LegalNoticePage.tsx",
		prerender: true,
	},
	{
		path: "/privacy",
		get name() { return t("common:pages.privacy_name"); },
		get description() { return t("common:pages.privacy_description"); },
		index: true,
		file: "legal/PrivacyPage.tsx",
		prerender: true,
	},
	{
		path: "/rules",
		get name() { return t("common:pages.rules_name"); },
		get description() { return t("common:pages.rules_description"); },
		index: true,
		file: "legal/RulesPage.tsx",
		prerender: true,
	},
	{
		path: "/accessibility",
		get name() { return t("common:pages.accessibility_name"); },
		get description() { return t("common:pages.accessibility_description"); },
		index: true,
		file: "legal/AccessibilityPage.tsx",
		prerender: true,
	},

	// Fuera de buscadores
	{
		path: "/rooms/:id",
		get name() { return t("common:pages.rooms_id_name"); },
		get title() { return t("common:pages.rooms_id_title"); },
		get description() { return t("common:pages.rooms_id_description"); },
	},
	{ path: "/game/:id", get name() { return t("common:pages.game_id_name"); } },
	{ path: "/profile", get name() { return t("common:pages.profile_name"); } },
	{ path: "/profile/:userId", get name() { return t("common:pages.profile_userId_name"); } },
	{ path: "/archivo", get name() { return t("common:pages.archivo_name"); } },
	{ path: "/admin", get name() { return t("common:pages.admin_name"); } },
	{ path: "/pruebas/partida", get name() { return t("common:pages.pruebas_partida_name"); } },
	{ path: "/room-not-found", get name() { return t("common:pages.room_not_found_name"); } },
	{ path: "/social-error", get name() { return t("common:pages.social_error_name"); } },
	{ path: "/unauthorized", get name() { return t("common:pages.unauthorized_name"); } },
	{ path: "/user-not-found", get name() { return t("common:pages.user_not_found_name"); } },
	{ path: "/room-full", get name() { return t("common:pages.room_full_name"); } },
	{ path: "/game-already-started", get name() { return t("common:pages.game_already_started_name"); } },
	{ path: "/already-in-another-room", get name() { return t("common:pages.already_in_another_room_name"); } },
];

export const NOT_FOUND: PageInfo = { path: "", get name() { return t("common:pages.name"); } };

/** «/rooms/:id» como expresión regular: vale para el navegador y para Nginx */
export const pathPattern = (path: string) => `^${path.replace(/:\w+/g, "[^/]+")}$`;

const PATTERNS = PAGES.map((page) => ({ page, pattern: new RegExp(pathPattern(page.path)) }));

export const findPage = (pathname: string) =>
	PATTERNS.find(({ pattern }) => pattern.test(pathname))?.page ?? NOT_FOUND;

export const titleOf = (page: PageInfo) => page.title ?? `${page.name} - ${SITE_NAME}`;

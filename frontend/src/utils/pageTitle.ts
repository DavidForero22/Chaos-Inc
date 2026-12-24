// Título de cada página: el de la pestaña del navegador y el nombre de la zona principal

const TITLES: [RegExp, string][] = [
	[/^\/$/, "Inicio"],
	[/^\/rooms$/, "Salas"],
	[/^\/rooms\//, "Entrando en la sala"],
	[/^\/game\//, "Partida"],
	[/^\/pruebas\/partida$/, "Banco de pruebas"],
	[/^\/leaderboard$/, "Clasificación"],
	[/^\/profile(\/|$)/, "Perfil"],
	[/^\/how-to-play$/, "Cómo jugar"],
	[/^\/know-more$/, "Saber más"],
	[/^\/archivo$/, "Archivo"],
	[/^\/legal$/, "Aviso legal"],
	[/^\/privacy$/, "Privacidad y cookies"],
	[/^\/rules$/, "Normas de uso"],
	[/^\/accessibility$/, "Accesibilidad"],
	[/^\/admin$/, "Administración"],
	[/^\/room-not-found$/, "Sala no encontrada"],
	[/^\/social-error$/, "Fallo de credenciales"],
	[/^\/unauthorized$/, "Acceso denegado"],
	[/^\/user-not-found$/, "Usuario no encontrado"],
	[/^\/room-full$/, "Sala completa"],
	[/^\/game-already-started$/, "Partida en curso"],
	[/^\/already-in-another-room$/, "Ya estás en otra sala"],
];

export const pageName = (pathname: string) =>
	TITLES.find(([path]) => path.test(pathname))?.[1] ?? "Página no encontrada";

export const pageTitle = (pathname: string) => `${pageName(pathname)} - Chaos Resources`;

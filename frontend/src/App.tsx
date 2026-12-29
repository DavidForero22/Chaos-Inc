import {
	BrowserRouter as Router,
	Routes,
	Route,
	Navigate,
} from "react-router-dom";
import { Suspense, lazy } from "react";

// -- IMPORTACIONES SÍNCRONAS (Componentes globales y Layouts siempre visibles) --
import { GlobalLoader } from "./components/ui/GlobalLoader.tsx";
import { LogoLoader } from "./components/ui/Logo.tsx";
import NotebookLayout from "./layouts/NotebookLayout.tsx";
import { useSessionGuard } from "./hooks/useSessionGuard.ts";
import { useTheme } from "./hooks/ui/useTheme.ts";
import { useInboxSocket } from "./hooks/inbox/useInboxSocket.ts";
import { AchievementNotification } from "./components/ui/AchievementNotification.tsx";
import { InboxCard } from "./components/inbox/InboxCard.tsx";
import AdminGuard from "./components/admin/AdminGuard.tsx";
import { Toast } from "./components/ui/Toast/Toast.tsx";
import { GlobalRoomManager } from "./components/lobby/GlobalRoomManager.tsx";
import RoomJoinInterceptor from "./components/lobby/RoomJoinInterceptor.tsx";
import RouteChange from "./components/ui/RouteChange.tsx";
import { TEXT_PAGES } from "./pages/textPages.ts";
import { useTranslation } from "react-i18next";
import { loadTexts, t, withTexts } from "./i18n/index.ts";

// -- IMPORTACIONES PEREZOSAS --
// Solo se descargarán cuando el usuario intente acceder a esa ruta
const LeaderboardPage = lazy(() => import("./pages/leaderboard/LeaderboardPage.tsx"));
const RoomsPage = lazy(() => {
	// Quien entra en Salas va a jugar: los textos de la partida se adelantan, sin esperarlos
	void loadTexts("play");
	return import("./pages/rooms/RoomsPage.tsx");
});
const GameBoardPage = lazy(withTexts("play", () => import("./pages/GameBoardPage.tsx")));
const GameLabPage = lazy(withTexts("play", () => import("./pages/GameLabPage.tsx")));
const ProfilePage = lazy(withTexts("play", () => import("./pages/profile/ProfilePage.tsx")));
const PublicProfilePage = lazy(
	withTexts("play", () => import("./pages/profile/PublicProfilePage.tsx")),
);
const AdminPage = lazy(withTexts("play", () => import("./pages/AdminPage.tsx")));
const SecretRoomPage = lazy(() => import("./pages/info/SecretRoomPage.tsx"));

// Páginas de Error (Lazy)
const RoomNotFoundPage = lazy(
	() => import("./pages/errors/RoomNotFoundPage.tsx"),
);
const SocialLinkingErrorPage = lazy(
	() => import("./pages/errors/SocialLinkingErrorPage.tsx"),
);
const UnauthorizedPage = lazy(
	() => import("./pages/errors/UnauthorizedPage.tsx"),
);
const PageNotFoundPage = lazy(
	() => import("./pages/errors/PageNotFoundPage.tsx"),
);
const UserNotFoundPage = lazy(
	() => import("./pages/errors/UserNotFoundPage.tsx"),
);
const RoomFullPage = lazy(() => import("./pages/errors/RoomFullPage.tsx"));
const GameAlreadyStartedPage = lazy(
	() => import("./pages/errors/GameAlreadyStartedPage.tsx"),
);
const AlreadyInAnotherRoomPage = lazy(
	() => import("./pages/errors/AlreadyInAnotherRoomPage.tsx"),
);

// ── Cargador estático para la navegación ──
const PageTransitionLoader = () => (
	<div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#393e42] text-white" role="status">
		<LogoLoader />
		<p className="mt-4 text-xl font-bold text-center tracking-widest uppercase [font-family:var(--ar-titulo)]">{t("common:app.cargandoPagina")}</p>
	</div>
);

function App() {
	useSessionGuard();
	useInboxSocket();
	useTheme();
	// Al cambiar de idioma se vuelve a pintar la web entera, con los textos nuevos
	useTranslation();

	return (
		<Router>
			<RouteChange />

			{/* Solo se ve al entrar en la partida: las páginas de la web llevan sus esqueletos (NotebookLayout) */}
			<Suspense fallback={<PageTransitionLoader />}>
				<Routes>
					{/* ── Rutas con el diseño de libreta ── */}
					<Route element={<NotebookLayout />}>
						{/* Portada, manual, «Saber más» y páginas legales */}
						{Object.entries(TEXT_PAGES).map(([path, { Page }]) => (
							<Route key={path} path={path} element={<Page />} />
						))}
						<Route path="/rooms" element={<RoomsPage />} />
						<Route path="/leaderboard" element={<LeaderboardPage />} />
						<Route path="/profile" element={<ProfilePage />} />
						<Route path="/profile/:userId" element={<PublicProfilePage />} />
						<Route path="/archivo" element={<SecretRoomPage />} />

						{/* ── Páginas de Error Explícitas ── */}
						<Route path="/room-not-found" element={<RoomNotFoundPage />} />
						<Route path="/social-error" element={<SocialLinkingErrorPage />} />
						<Route path="/unauthorized" element={<UnauthorizedPage />} />
						<Route path="/user-not-found" element={<UserNotFoundPage />} />
						<Route path="/room-full" element={<RoomFullPage />} />
						<Route
							path="/game-already-started"
							element={<GameAlreadyStartedPage />}
						/>
						<Route
							path="/already-in-another-room"
							element={<AlreadyInAnotherRoomPage />}
						/>

						{/* ── Rutas Trampa para URLs incorrectas ── */}
						<Route
							path="/rooms/*"
							element={<Navigate to="/room-not-found" replace />}
						/>
						<Route path="*" element={<PageNotFoundPage />} />

						{/* ── Ruta protegida para administradores ── */}
						<Route element={<AdminGuard />}>
							<Route path="/admin" element={<AdminPage />} />
						</Route>
					</Route>

					{/* ── Rutas con diseño propio ── */}
					<Route path="/rooms/:id" element={<RoomJoinInterceptor />} />
					<Route path="/game/:id" element={<><GameBoardPage /><GlobalLoader /></>} />
					<Route path="/pruebas/partida" element={<><GameLabPage /><GlobalLoader /></>} />

				</Routes>
			</Suspense>

			{/* ── COMPONENTES GLOBALES ── */}
			<GlobalRoomManager />
			<AchievementNotification />
			<InboxCard />
			<Toast />
		</Router>
	);
}

export default App;

import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { useRoomStore } from "../../store/room/useRoomStore";
import { useRoom } from "../../hooks/room/useRoom";

// Este componente está en todas las páginas: sus ventanas se descargan solo si hacen falta
const GuestNameModal = lazy(() => import("./GuestNameModal"));
const RoomPasswordBoard = lazy(() => import("./RoomPasswordModal"));
const RoomWidget = lazy(() => import("./RoomWidget"));

// Rutas donde no se ve el widget
const EXCLUDED_PATHS = [
	"/game",
	"/room-not-found",
	"/room-full",
	"/game-already-started",
	"/unauthorized",
	"/user-not-found",
	"/already-in-another-room",
];

export function GlobalRoomManager() {
	const location = useLocation();

	const roomId = useRoomStore((state) => state.roomId);

	const {
		room,
		user,
		needsPassword,
		passwordError,
		attemptJoin,
	} = useRoom(roomId || undefined);

	// Verificar si esta en una ruta excluida
	const isExcluded = EXCLUDED_PATHS.some((path) =>
		location.pathname.startsWith(path),
	);

	if (isExcluded || !roomId) return null;

	// Si necesitas contraseña
	if (needsPassword) {
		return (
			<div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 backdrop-blur-sm">
				<Suspense fallback={null}>
					<RoomPasswordBoard
						roomId={roomId}
						error={passwordError}
						onCancel={() => useRoomStore.getState().resetRoomStore(false)}
						onSubmit={attemptJoin}
					/>
				</Suspense>
			</div>
		);
	}

	// Si no está registrado
	if (!user) {
		return (
			<div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 backdrop-blur-sm">
				<Suspense fallback={null}>
					<GuestNameModal
						onClose={() => useRoomStore.getState().resetRoomStore(false)}
						onSuccess={() => attemptJoin()}
					/>
				</Suspense>
			</div>
		);
	}

	if (!room) return null;

	// En la página de salas, la sala de espera ya se ve entera
	if (room.status === "waiting" && location.pathname === "/rooms") return null;

	return (
		<Suspense fallback={null}>
			<RoomWidget room={room} />
		</Suspense>
	);
}

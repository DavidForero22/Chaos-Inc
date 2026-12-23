// src/pages/RoomsPage.tsx

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLobby } from "../../hooks/lobby/useLobby.ts";
import RoomList from "../../components/rooms/RoomList";
import CreateRoomModal from "../../components/rooms/CreateRoomModal";
import WaitingRoom from "../../components/lobby/WaitingRoom";
import GuestNameModal from "../../components/lobby/GuestNameModal";
import RoomPasswordBoard from "../../components/lobby/RoomPasswordModal.tsx";
import LoginModal from "../../components/ui/Modals/AuthModal/LoginModal";
import RegisterModal from "../../components/ui/Modals/AuthModal/RegisterModal";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import { useRoomStore } from "../../store/room/useRoomStore";
import type { RoomData } from "../../types/api";
import styles from "./RoomsPage.module.css";

type Notice = { text: string; action?: "login" | "register" | "return" };

const ACTION_LABEL = {
	login: "Iniciar sesión",
	register: "Registrarse",
	return: "Volver a mi sala",
};

export default function RoomsPage() {
	const {
		rooms,
		filteredRooms,
		searchQuery,
		setSearchQuery,
		handleJoinRoom,
		isLoadingRooms,
		loadFailed,
		fetchRooms,
		activeRoomId,
		isValidatingRoom,
	} = useLobby();
	const { user, isGuest } = useAuthStore();
	const currentRoom = useRoomStore((state) => state.room);
	const fetchRoomData = useRoomStore((state) => state.fetchRoomData);
	const navigate = useNavigate();

	const [showCreateModal, setShowCreateModal] = useState(false);
	const [authView, setAuthView] = useState<"login" | "register" | null>(null);
	const [notice, setNotice] = useState<Notice | null>(null);
	const noticeRef = useRef<HTMLDivElement>(null);

	// Sala a la que se está entrando y qué falta para hacerlo
	const [target, setTarget] = useState<RoomData | null>(null);
	const [step, setStep] = useState<"guest" | "password" | null>(null);
	const [passwordError, setPasswordError] = useState("");

	const activeRoom = rooms.find((room) => room.room_id === activeRoomId);

	// El aviso sale arriba: se acerca a la vista si se ha pulsado algo de más abajo
	useEffect(() => {
		if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
	}, [notice]);

	const join = async (room: RoomData, password = "") => {
		setPasswordError("");
		try {
			await handleJoinRoom(room.room_id, password);
			setStep(null);
		} catch (error: any) {
			const message =
				error.response?.data?.error || "No hemos podido entrar en la sala.";
			if (password) {
				setPasswordError(message);
			} else {
				setStep(null);
				setNotice({ text: message });
				fetchRooms(); // Lo más probable es que la sala haya cambiado
			}
		}
	};

	const askPasswordOrJoin = (room: RoomData) => {
		if (room.is_private) {
			setPasswordError("");
			setStep("password");
		} else {
			setStep(null);
			join(room);
		}
	};

	const alreadyInRoom = (toDo: string) =>
		setNotice({
			text: activeRoom
				? `Ya estás en «${activeRoom.name}». Sal de ella para ${toDo}.`
				: `Ya estás en una sala. Sal de ella para ${toDo}.`,
			action: "return",
		});

	const onEnter = (room: RoomData) => {
		setNotice(null);
		if (activeRoomId) return alreadyInRoom("cambiar de sala");
		setTarget(room);
		if (user) askPasswordOrJoin(room);
		else setStep("guest");
	};

	const onReturn = () => {
		setNotice(null);
		if (activeRoom?.status === "in_game") navigate(`/game/${activeRoom.room_id}`);
		// En espera se entra solo en cuanto llegan los datos: si no han llegado, se piden otra vez
		else
			fetchRoomData().catch(() =>
				setNotice({ text: "No hemos podido abrir tu sala. Vuelve a intentarlo." }),
			);
	};

	const onCreate = () => {
		setNotice(null);
		if (!user) {
			setNotice({
				text: "Para crear una sala necesitas una cuenta. Para entrar en una, no.",
				action: "login",
			});
		} else if (isGuest) {
			setNotice({
				text: "Los invitados no pueden crear salas. Regístrate para hacerlo.",
				action: "register",
			});
		} else if (activeRoomId) {
			alreadyInRoom("crear otra");
		} else {
			setShowCreateModal(true);
		}
	};

	const onNoticeAction = (action: NonNullable<Notice["action"]>) => {
		setNotice(null);
		if (action === "return") onReturn();
		else setAuthView(action);
	};

	const renderRooms = () => {
		if (!isLoadingRooms && rooms.length === 0) {
			return loadFailed ? (
				<div className={styles.empty} role="alert">
					<h2>No podemos cargar las salas</h2>
					<p>Revisa tu conexión y vuelve a intentarlo.</p>
					<button type="button" className="ar-btn" onClick={() => fetchRooms(true)}>
						Reintentar
					</button>
				</div>
			) : (
				<div className={styles.empty}>
					<h2>Todavía no hay nadie</h2>
					<p>Crea la primera sala y pasa el código a tus amigos.</p>
					<button type="button" className="ar-btn" onClick={onCreate}>
						Crear una sala
					</button>
				</div>
			);
		}

		if (!isLoadingRooms && filteredRooms.length === 0) {
			return (
				<div className={styles.empty} role="status">
					<h2>No hay ninguna sala con «{searchQuery.trim()}»</h2>
					<p>Comprueba el nombre o el código. Puede que ya se haya cerrado.</p>
					<button
						type="button"
						className="ar-btn ar-btn--sec"
						onClick={() => setSearchQuery("")}
					>
						Ver todas
					</button>
				</div>
			);
		}

		return (
			<RoomList
				rooms={filteredRooms}
				activeRoomId={activeRoomId}
				isLoading={isLoadingRooms}
				onEnter={onEnter}
				onReturn={onReturn}
			/>
		);
	};

	// Ya estás dentro de una sala que espera: se ve por dentro en lugar del pasillo
	if (user && currentRoom?.status === "waiting" && currentRoom.room_id === activeRoomId) {
		return <WaitingRoom key={currentRoom.room_id} room={currentRoom} />;
	}

	return (
		<main className="pb-6">
			<header className={styles.top}>
				<h1 className={`ar-titulo ${styles.title}`}>Salas</h1>
				<input
					id="room-search"
					type="search"
					autoComplete="off"
					placeholder="Nombre o código"
					aria-label="Buscar sala por nombre o código"
					value={searchQuery}
					onChange={(e) => setSearchQuery(e.target.value)}
					className={styles.search}
				/>
				<button
					type="button"
					className={`ar-btn ${styles.create}`}
					onClick={onCreate}
					// Solo mientras se comprueba si sigues en una sala
					disabled={isValidatingRoom}
				>
					Crear una sala
				</button>
			</header>

			<div ref={noticeRef} className={styles.notice} role="status">
				{notice && (
					<div className={styles.noticeBox}>
						<p>{notice.text}</p>
						{notice.action && (
							<button
								type="button"
								className="ar-btn ar-btn--sm"
								onClick={() => onNoticeAction(notice.action!)}
							>
								{ACTION_LABEL[notice.action]}
							</button>
						)}
						<button
							type="button"
							className={styles.close}
							aria-label="Cerrar aviso"
							onClick={() => setNotice(null)}
						>
							×
						</button>
					</div>
				)}
			</div>

			<section aria-label="Lista de salas">{renderRooms()}</section>

			{showCreateModal && user && (
				<CreateRoomModal onClose={() => setShowCreateModal(false)} user={user} />
			)}

			{authView === "login" && (
				<LoginModal
					onClose={() => setAuthView(null)}
					onSwitchToRegister={() => setAuthView("register")}
				/>
			)}
			{authView === "register" && (
				<RegisterModal
					onClose={() => setAuthView(null)}
					onSwitchToLogin={() => setAuthView("login")}
				/>
			)}

			{step === "guest" && target && (
				<GuestNameModal
					onClose={() => setStep(null)}
					onSuccess={() => askPasswordOrJoin(target)}
				/>
			)}

			{step === "password" && target && (
				<RoomPasswordBoard
					roomId={target.room_id}
					error={passwordError}
					onCancel={() => setStep(null)}
					onSubmit={(password) => join(target, password)}
				/>
			)}
		</main>
	);
}

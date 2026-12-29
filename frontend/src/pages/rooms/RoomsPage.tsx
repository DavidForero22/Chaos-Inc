// src/pages/RoomsPage.tsx

import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLobby } from "../../hooks/lobby/useLobby.ts";
import RoomList from "../../components/rooms/RoomList";
import CreateRoomModal from "../../components/rooms/CreateRoomModal";
import SoloGameModal from "../../components/rooms/SoloGameModal";
import WaitingRoom from "../../components/lobby/WaitingRoom";
import GuestNameModal from "../../components/lobby/GuestNameModal";
import RoomPasswordBoard from "../../components/lobby/RoomPasswordModal.tsx";
import LoginModal from "../../components/ui/Modals/AuthModal/LoginModal";
import RegisterModal from "../../components/ui/Modals/AuthModal/RegisterModal";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import { useInboxStore } from "../../store/inbox/useInboxStore";
import { useRoomStore } from "../../store/room/useRoomStore";
import type { RoomData } from "../../types/api";
import styles from "./RoomsPage.module.css";
import { t } from "../../i18n/index.ts";

type Notice = { text: string; action?: "login" | "register" | "return" };

const ACTION_LABEL = {
	get login() { return t("rooms:roomsPage.login"); },
	get register() { return t("rooms:roomsPage.register"); },
	get return() { return t("rooms:roomsPage.return"); },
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
	// «/rooms?bots» abre directamente la partida contra bots (portada y final de la anterior)
	const [searchParams, setSearchParams] = useSearchParams();
	const [soloStep, setSoloStep] = useState<"guest" | "setup" | null>(null);
	const [authView, setAuthView] = useState<"login" | "register" | null>(null);
	const [notice, setNotice] = useState<Notice | null>(null);
	const noticeRef = useRef<HTMLDivElement>(null);

	// Sala a la que se está entrando y qué falta para hacerlo
	const [target, setTarget] = useState<RoomData | null>(null);
	const [step, setStep] = useState<"guest" | "password" | null>(null);
	const [passwordError, setPasswordError] = useState("");
	const [enteringId, setEnteringId] = useState<string | null>(null);

	// Las partidas contra bots no salen en la lista
	const activeRoom = [...rooms, ...(currentRoom ? [currentRoom] : [])].find((room) => room.room_id === activeRoomId);

	// El aviso sale arriba: se acerca a la vista si se ha pulsado algo de más abajo
	useEffect(() => {
		if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
	}, [notice]);

	const join = async (room: RoomData, password = "") => {
		if (enteringId) return;
		setPasswordError("");
		setEnteringId(room.room_id);
		try {
			await handleJoinRoom(room.room_id, password);
			setStep(null);
		} catch (error: any) {
			const message =
				error.response?.data?.error || t("rooms:roomsPage.noHemosPodidoEntrarEnLa");
			if (password) {
				setPasswordError(message);
			} else {
				setStep(null);
				setNotice({ text: message });
				fetchRooms(); // Lo más probable es que la sala haya cambiado
			}
		} finally {
			setEnteringId(null);
		}
	};

	const askPasswordOrJoin = (room: RoomData) => {
		// Con una invitación se entra sin clave
		const isInvited = useInboxStore.getState().invites.some(({ room_id }) => room_id === room.room_id);
		if (room.is_private && !isInvited) {
			setPasswordError("");
			setStep("password");
		} else {
			setStep(null);
			join(room);
		}
	};

	const alreadyInRoom = (toDo: "crear" | "cambiar" | "bots") =>
		setNotice({
			text: activeRoom
				? t(`rooms:roomsPage.salDeLaSala_${toDo}`, { name: activeRoom.name })
				: t(`rooms:roomsPage.salDeUnaSala_${toDo}`),
			action: "return",
		});

	const onEnter = (room: RoomData) => {
		setNotice(null);
		if (activeRoomId) return alreadyInRoom("cambiar");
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
				setNotice({ text: t("rooms:roomsPage.noHemosPodidoAbrirTuSala") }),
			);
	};

	const onSolo = () => {
		setNotice(null);
		if (activeRoomId) alreadyInRoom("bots");
		else setSoloStep(user ? "setup" : "guest");
	};

	const wantsSolo = searchParams.has("bots");
	useEffect(() => {
		if (!wantsSolo || isValidatingRoom) return;
		setSearchParams({}, { replace: true });
		onSolo();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [wantsSolo, isValidatingRoom]);

	const onCreate = () => {
		setNotice(null);
		if (!user) {
			setNotice({
				text: t("rooms:roomsPage.paraCrearUnaSalaNecesitasUna"),
				action: "login",
			});
		} else if (isGuest) {
			setNotice({
				text: t("rooms:roomsPage.losInvitadosNoPuedenCrearSalas"),
				action: "register",
			});
		} else if (activeRoomId) {
			alreadyInRoom("crear");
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
					<h2>{t("rooms:roomsPage.noPodemosCargarLasSalas")}</h2>
					<p>{t("rooms:roomsPage.revisaTuConexionYVuelveA")}</p>
					<button type="button" className="ar-btn" onClick={() => fetchRooms(true)}>{t("rooms:roomsPage.reintentar")}</button>
				</div>
			) : (
				<div className={styles.empty}>
					<h2>{t("rooms:roomsPage.todaviaNoHayNadie")}</h2>
					<p>{t("rooms:roomsPage.creaLaPrimeraSalaYPasa")}</p>
					<button type="button" className="ar-btn" onClick={onCreate}>{t("rooms:roomsPage.crearUnaSala")}</button>
				</div>
			);
		}

		if (!isLoadingRooms && filteredRooms.length === 0) {
			return (
				<div className={styles.empty} role="status">
					<h2>{t("rooms:roomsPage.noHayNingunaSalaCon", { searchQuery: searchQuery.trim() })}</h2>
					<p>{t("rooms:roomsPage.compruebaElNombreOElCodigo")}</p>
					<button
						type="button"
						className="ar-btn ar-btn--sec"
						onClick={() => setSearchQuery("")}
					>{t("rooms:roomsPage.verTodas")}</button>
				</div>
			);
		}

		return (
			<RoomList
				rooms={filteredRooms}
				activeRoomId={activeRoomId}
				enteringId={enteringId}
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
		<div className="pb-6">
			<header className={styles.top}>
				<h1 className={`ar-titulo ${styles.title}`}>{t("rooms:roomsPage.salas")}</h1>
				<input
					id="room-search"
					type="search"
					autoComplete="off"
					placeholder={t("rooms:roomsPage.nombreOCodigo")}
					aria-label={t("rooms:roomsPage.buscarSalaPorNombreOCodigo")}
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
					aria-label={t("rooms:roomsPage.crearUnaSala")}
				>
					<span className={styles.createLong}>{t("rooms:roomsPage.crearUnaSala")}</span>
					<span className={styles.createShort}>{t("rooms:roomsPage.crear")}</span>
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
							aria-label={t("rooms:roomsPage.cerrarAviso")}
							onClick={() => setNotice(null)}
						>
							×
						</button>
					</div>
				)}
			</div>

			<section className={styles.solo} aria-labelledby="solo-title">
				<div>
					<h2 id="solo-title">{t("rooms:roomsPage.noTienesConQuienJugar")}</h2>
					<p>{t("rooms:roomsPage.practicaContraBots")}</p>
				</div>
				<button type="button" className="ar-btn ar-btn--sec" onClick={onSolo} disabled={isValidatingRoom}>
					{t("rooms:roomsPage.jugarContraBots")}
				</button>
			</section>

			<section aria-label={t("rooms:roomsPage.listaDeSalas")}>{renderRooms()}</section>

			{showCreateModal && user && (
				<CreateRoomModal onClose={() => setShowCreateModal(false)} user={user} />
			)}

			{soloStep === "guest" && (
				<GuestNameModal onClose={() => setSoloStep(null)} onSuccess={() => setSoloStep("setup")} />
			)}
			{soloStep === "setup" && <SoloGameModal onClose={() => setSoloStep(null)} />}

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
		</div>
	);
}

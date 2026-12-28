// src/components/rooms/CreateRoomModal.tsx
// Accesibilidad comprobada: SI

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import ModalLayout from "../ui/Modals/ModalLayout.tsx";
import styles from "../ui/Modals/ModalLayout.module.css";
import { useAuth } from "../../hooks/auth/useAuth";
import { useRoomStore } from "../../store/room/useRoomStore.ts";
import { logWithTime } from "../../utils/logger";
import CreateRoomFormFields from "./CreateRoomFormFields";
import { t } from "../../i18n/index.ts";

interface CreateRoomModalProps {
	onClose: () => void;
	user: string;
}

export default function CreateRoomModal({ onClose }: CreateRoomModalProps) {
	const navigate = useNavigate();
	const { role } = useAuth();
	const isAdmin = role === "admin";

	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
	const [formData, setFormData] = useState({
		name: "",
		is_private: false,
		password: "",
		keep_password: false,
		max_players: 4,
		turn_timeout: 80,
		is_debug: false,
		can_invite: true,
	});

	const handleCreateRoom = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		setFieldErrors({});
		setIsLoading(true);
		try {
			const response = await api.post("/rooms", formData);
			localStorage.setItem("game_token", response.data.game_token);
			useRoomStore.getState().setRoomId(response.data.room_id);

			const rawRoomData = response.data;
			logWithTime(
				"CreateRoomModal.tsx::handleCreateRoom() - Creando sala.",
				rawRoomData,
				"info",
			);

			useRoomStore.setState({
				roomId: response.data.room_id,
				hasToken: true,
				// La respuesta trae los datos en bruto, sin personajes: la sesión pide la sala en cuanto cambia el id
				room: null,
				isJoining: false,
			});

			onClose();
			navigate("/rooms");
		} catch (err: any) {
			// Los de nombre y contraseña salen en su campo; el resto, abajo
			const errors = err.response?.data?.errors ?? {};
			setFieldErrors(errors);
			if (errors.name || errors.password) return;

			const errorMessage =
				err.response?.data?.message ||
				err.response?.data?.error ||
				t("rooms:createRoomModal.huboUnErrorAlCrearLa");
			setError(errorMessage);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<ModalLayout
			title={t("rooms:createRoomModal.crearSala")}
			subtitle={t("rooms:createRoomModal.formularioDeReservaDeSalaAnexo")}
			onClose={onClose}
			onSubmit={handleCreateRoom}
			isLoading={isLoading}
			submitText={t("rooms:createRoomModal.crearSala2")}
			loadingText={t("rooms:createRoomModal.aprobando")}
		>
			<CreateRoomFormFields
				formData={formData}
				setFormData={setFormData}
				isAdmin={isAdmin}
				isEditing={false}
				originalIsPrivate={false}
				fieldErrors={fieldErrors}
			/>

			{error && (
				<p className={styles.error} role="alert">
					⚠ {error}
				</p>
			)}
		</ModalLayout>
	);
}

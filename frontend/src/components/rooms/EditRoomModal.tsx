// src/components/rooms/EditRoomModal.tsx
import { useState } from "react";
import api from "../../api/axios";
import ModalLayout from "../ui/Modals/ModalLayout";
import styles from "../ui/Modals/ModalLayout.module.css";
import { useAuth } from "../../hooks/auth/useAuth";
import type { RoomData } from "../../types/api";
import CreateRoomFormFields from "./CreateRoomFormFields";
import { t } from "../../i18n";

interface EditRoomModalProps {
	room: RoomData;
	onClose: () => void;
}

export default function EditRoomModal({ room, onClose }: EditRoomModalProps) {
	const { role } = useAuth();
	const isAdmin = role === "admin";

	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

	const [formData, setFormData] = useState({
		name: room.name,
		is_private: room.is_private,
		password: "",
		keep_password: room.is_private,
		max_players: room.max_players,
		turn_timeout: room.turn_timeout || 80,
		is_debug: room.is_debug || false,
		can_invite: room.can_invite,
	});

	const handleUpdateRoom = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		setFieldErrors({});
		setIsLoading(true);
		try {
			await api.put(`/rooms/${room.room_id}`, formData);
			onClose();
		} catch (err: any) {
			// Los de nombre y contraseña salen en su campo; el resto, abajo
			const errors = err.response?.data?.errors ?? {};
			setFieldErrors(errors);
			if (errors.name || errors.password) return;

			const errorMessage =
				err.response?.data?.message ||
				err.response?.data?.error ||
				t("rooms:editRoomModal.huboUnErrorAlActualizarLa");
			setError(errorMessage);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<ModalLayout
			title={t("rooms:editRoomModal.editarSala")}
			subtitle={t("rooms:editRoomModal.modificacionDeReservaAnexoS4b")}
			onClose={onClose}
			onSubmit={handleUpdateRoom}
			isLoading={isLoading}
			submitText={t("rooms:editRoomModal.guardarCambios")}
			loadingText={t("rooms:editRoomModal.guardando")}
		>
			<CreateRoomFormFields
				formData={formData}
				setFormData={setFormData}
				isAdmin={isAdmin}
				isEditing={true}
				originalIsPrivate={room.is_private}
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

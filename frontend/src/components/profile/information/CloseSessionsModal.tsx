// src/components/profile/information/CloseSessionsModal.tsx
// Cierra la sesión de la cuenta en todos los dispositivos.

import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../../api/axios.ts";
import { useAuthStore } from "../../../store/auth/useAuthStore.ts";
import { useToastStore } from "../../../store/ui/useToastStore.ts";
import ModalLayout from "../../ui/Modals/ModalLayout.tsx";
import styles from "./EditProfileModal.module.css";
import { t } from "../../../i18n/index.ts";

interface CloseSessionsModalProps {
	hasPassword: boolean;
	onClose: () => void;
}

export default function CloseSessionsModal({ hasPassword, onClose }: CloseSessionsModalProps) {
	const navigate = useNavigate();
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);
		setIsLoading(true);

		try {
			await api.post("/logout-all", hasPassword ? { password } : {});
			localStorage.removeItem("game_token");
			useAuthStore.getState().logout();
			useToastStore.getState().showToast(t("profile:closeSessionsModal.seHanCerradoTodasTusSesiones"), "success");
			navigate("/");
		} catch (err: any) {
			setError(
				err.response?.data?.errors?.password?.[0] ?? t("profile:closeSessionsModal.noSeHanPodidoCerrarLas"),
			);
			setIsLoading(false);
		}
	};

	return (
		<ModalLayout
			title={t("profile:closeSessionsModal.cerrarTodasLasSesiones")}
			subtitle={t("profile:closeSessionsModal.tambienSeCerraraEnEste")}
			onClose={onClose}
			onSubmit={handleSubmit}
			isLoading={isLoading}
			submitText={t("profile:closeSessionsModal.cerrarTodas")}
			loadingText={t("profile:closeSessionsModal.cerrando")}
		>
			{hasPassword ? (
				<div className={styles.formGroup}>
					<label htmlFor="close-sessions-password" className={styles.label}>{t("profile:closeSessionsModal.tuContrasena")}</label>
					<input
						id="close-sessions-password"
						autoComplete="current-password"
						type="password"
						className={`${styles.input} ${error ? styles.inputError : ""}`}
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
						aria-invalid={!!error}
						aria-describedby={error ? "close-sessions-error" : undefined}
					/>
				</div>
			) : (
				<p className={styles.hint}>{t("profile:closeSessionsModal.tendrasQueVolverAEntrarCon")}</p>
			)}
			{error && (
				<p id="close-sessions-error" className={styles.errorText} role="alert">
					{error}
				</p>
			)}
		</ModalLayout>
	);
}

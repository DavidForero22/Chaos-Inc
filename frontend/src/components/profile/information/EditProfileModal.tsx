// src/components/profile/EditProfileModal.tsx
// Accesibilidad comprobada: SI

import { useState, type FormEvent } from "react";
import ModalLayout from "../../ui/Modals/ModalLayout.tsx";
import styles from "./EditProfileModal.module.css";
import type { UserRecord } from "../../../types/user.ts";
import { t } from "../../../i18n/index.ts";

interface EditProfileModalProps {
	user?: UserRecord | null;
	onClose: () => void;
	onSubmit: (data: any) => Promise<void>;
	isLoading?: boolean;
}

export default function EditProfileModal({
	user,
	onClose,
	onSubmit,
	isLoading = false,
}: EditProfileModalProps) {
	const [username, setUsername] = useState(user?.username || "");
	const [email, setEmail] = useState(user?.email || "");
	const [password, setPassword] = useState("");
	const [currentPassword, setCurrentPassword] = useState("");

	// ESTADOS PARA ERRORES
	const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
	const [generalError, setGeneralError] = useState<string | null>(null);

	const isOAuthUser =
		(user?.socialAccounts && user.socialAccounts.length > 0) || false;

	const changesEmail = !isOAuthUser && email.trim() !== "" && email !== user?.email;
	const needsCurrentPassword =
		user?.hasPassword !== false && (changesEmail || password.trim() !== "");

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();

		// Limpiar los errores antes de un nuevo intento
		setFieldErrors({});
		setGeneralError(null);

		const payload: any = {};
		if (username.trim() !== "" && username !== user?.username)
			payload.username = username;
		if (changesEmail) payload.email = email;
		if (password.trim() !== "") payload.password = password;
		if (needsCurrentPassword) payload.current_password = currentPassword;

		try {
			// Esperar la respuesta. Si falla, saltará al catch
			await onSubmit(payload);
		} catch (err: any) {
			// Si es un error 422 de validación
			if (err.response?.status === 422) {
				setFieldErrors(err.response.data.errors);
			} else {
				// Otro tipo de error (500, error de red, etc)
				setGeneralError(
					err.response?.data?.message ||
						t("profile:editProfileModal.ocurrioUnErrorInesperadoAl"),
				);
			}
		}
	};

	return (
		<ModalLayout
			title={t("profile:editProfileModal.editarIdentidad")}
			subtitle={t("profile:editProfileModal.modificaTusCredencialesDeAcceso")}
			onClose={onClose}
			onSubmit={handleSubmit}
			isLoading={isLoading}
			submitText={t("profile:editProfileModal.guardarCambios2")}
		>
			{generalError && (
				<div
					className={`${styles.warningBox} ${styles.criticalWarning} mb-6`}
					role="alert"
					aria-live="assertive"
					aria-atomic="true"
				>
					<p className={styles.warningText}>
						<strong>{t("profile:editProfileModal.error")}</strong> {generalError}
					</p>
				</div>
			)}

			<div className={styles.formGroup}>
				<label htmlFor="username-input" className={styles.label}>{t("profile:editProfileModal.nombreDeUsuario")}</label>
				<input
					id="username-input"
					autoComplete="nickname"
					type="text"
					className={`${styles.input} ${fieldErrors.username ? styles.inputError : ""}`}
					value={username}
					onChange={(e) => setUsername(e.target.value)}
					maxLength={30}
					placeholder={t("profile:editProfileModal.nuevoNombreDeUsuario")}
					required
					aria-required="true"
					aria-invalid={!!fieldErrors.username}
					aria-describedby={fieldErrors.username ? "username-error" : undefined}
				/>
				{fieldErrors.username && (
					<p id="username-error" className={styles.errorText} role="alert">
						{fieldErrors.username[0]}
					</p>
				)}
			</div>

			<div className={styles.formGroup}>
				<label htmlFor="email-input" className={styles.label}>{t("profile:editProfileModal.correoElectronico")}</label>
				<input
					id="email-input"
					autoComplete="email"
					type="email"
					className={`${styles.input} ${isOAuthUser ? styles.inputDisabled : ""} ${fieldErrors.email ? styles.inputError : ""}`}
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					placeholder={t("profile:editProfileModal.ejemploDeCorreo")}
					disabled={isOAuthUser}
					aria-required="true"
					aria-invalid={!!fieldErrors.email}
					aria-describedby={`${fieldErrors.email ? "email-error" : ""} ${isOAuthUser ? "email-oauth-warning" : ""}`.trim()}
				/>
				{isOAuthUser && (
					<p id="email-oauth-warning" className={styles.oauthWarning}>{t("profile:editProfileModal.bloqueadoTuCuentaEstaVinculadaA")}</p>
				)}
				{fieldErrors.email && (
					<p id="email-error" className={styles.errorText} role="alert">
						{fieldErrors.email[0]}
					</p>
				)}
			</div>

			<div className={styles.formGroup}>
				<label htmlFor="password-input" className={styles.label}>{t("profile:editProfileModal.nuevaContrasena")}</label>
				<input
					id="password-input"
					autoComplete="new-password"
					type="password"
					className={`${styles.input} ${fieldErrors.password ? styles.inputError : ""}`}
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					placeholder={t("profile:editProfileModal.dejaEnBlancoParaMantenerLa")}
					minLength={8}
					aria-invalid={!!fieldErrors.password}
					aria-describedby={`${fieldErrors.password ? "password-error" : ""} password-hint`.trim()}
				/>
				<p id="password-hint" className={styles.hint}>{t("profile:editProfileModal.minimo8CaracteresDejaEnBlanco")}</p>
				{fieldErrors.password && (
					<p id="password-error" className={styles.errorText} role="alert">
						{fieldErrors.password[0]}
					</p>
				)}
			</div>

			{needsCurrentPassword && (
				<div className={styles.formGroup}>
					<label htmlFor="current-password-input" className={styles.label}>{t("profile:editProfileModal.contrasenaActual")}</label>
					<input
						id="current-password-input"
						autoComplete="current-password"
						type="password"
						className={`${styles.input} ${fieldErrors.current_password ? styles.inputError : ""}`}
						value={currentPassword}
						onChange={(e) => setCurrentPassword(e.target.value)}
						required
						aria-invalid={!!fieldErrors.current_password}
						aria-describedby={`${fieldErrors.current_password ? "current-password-error" : ""} current-password-hint`.trim()}
					/>
					<p id="current-password-hint" className={styles.hint}>{t("profile:editProfileModal.haceFaltaParaCambiarElCorreo")}</p>
					{fieldErrors.current_password && (
						<p id="current-password-error" className={styles.errorText} role="alert">
							{fieldErrors.current_password[0]}
						</p>
					)}
				</div>
			)}
		</ModalLayout>
	);
}

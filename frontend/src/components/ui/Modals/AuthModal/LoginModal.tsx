// Accesibilidad comprobada: SI

import { useState } from "react";
import { useAuth } from "../../../../hooks/auth/useAuth";
import LegalConsent from "../../LegalConsent.tsx";
import ModalLayout from "../ModalLayout";
import styles from "../ModalLayout.module.css";
import { GoogleIcon, DiscordIcon } from "../../AuthIcons";

interface LoginModalProps {
	onClose: () => void;
	onSwitchToRegister?: () => void;
	onSuccess?: () => void; // Para auto-unirse a la sala
	isGuestFlow?: boolean; // Para saber de dónde viene el user
	/** Correo de la cuenta que se acaba de crear */
	registeredEmail?: string;
}

const BACKEND_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function LoginModal({
	onClose,
	onSwitchToRegister,
	onSuccess,
	isGuestFlow = false,
	registeredEmail,
}: LoginModalProps) {
	const { login, isLoading, error, clearError } = useAuth();
	const [credentials, setCredentials] = useState({
		email: registeredEmail ?? "",
		password: "",
		remember: false,
	});

	const handleLogin = async (e: React.FormEvent) => {
		e.preventDefault();
		const ok = await login(credentials);
		if (ok) {
			if (onSuccess) onSuccess();
			else onClose();
		}
	};

	const handleSocialLogin = (provider: "google" | "discord") => {
		// Obtener la ruta actual (ej: /room/123) para decirle al backend que devuelva aquí
		const currentPath = encodeURIComponent(window.location.pathname);
		window.location.href = `${BACKEND_URL}/auth/${provider}/redirect?return_to=${currentPath}`;
	};

	return (
		<ModalLayout
			title="Acceso"
			subtitle={
				isGuestFlow ? "Inicia sesión para unirte a la sala" : "Identificación del personal"
			}
			onClose={onClose}
			onSubmit={handleLogin}
			isLoading={isLoading}
			submitText="Acceder"
			loadingText="Verificando..."
			disableBackdropClick={isGuestFlow} // Evita cerrar si viene de invitado
			switchButton={
				onSwitchToRegister && (
					<button
						type="button"
						className={styles.switchLink}
						onClick={() => {
							clearError();
							onSwitchToRegister();
						}}
					>
						→ Crear cuenta
					</button>
				)
			}
		>
			{registeredEmail && (
				<p className={styles.success} role="status">
					Cuenta creada. Escribe tu contraseña para entrar.
				</p>
			)}

			{/* Campo: Correo */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum} aria-hidden="true">
					1.
				</span>
				<div className={styles.fieldWrap}>
					<label
						className={`${styles.label} ${styles.labelFirst}`}
						htmlFor="login-email"
					>
						Correo electrónico
					</label>
					<input
						className={styles.input}
						id="login-email"
						type="text"
						autoComplete="username"
						placeholder="Tu correo..."
						required
						autoFocus={!registeredEmail}
						value={credentials.email}
						onChange={(e) =>
							setCredentials((prev) => ({ ...prev, email: e.target.value }))
						}
						aria-required="true"
					/>
				</div>
			</div>

			{/* Campo: Contraseña */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum} aria-hidden="true">
					2.
				</span>
				<div className={styles.fieldWrap}>
					<label className={styles.label} htmlFor="login-password">
						Contraseña
					</label>
					<input
						className={styles.input}
						id="login-password"
						autoFocus={!!registeredEmail}
						type="password"
						autoComplete="current-password"
						placeholder="••••••••"
						minLength={8}
						maxLength={128}
						required
						value={credentials.password}
						onChange={(e) =>
							setCredentials((prev) => ({ ...prev, password: e.target.value }))
						}
						aria-required="true"
					/>
				</div>
			</div>

			{/* Recordar sesión */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum} aria-hidden="true"></span>
				<div
					className={styles.fieldWrap}
					style={{
						display: "flex",
						flexDirection: "row",
						alignItems: "center",
						gap: "8px",
						paddingTop: "14px",
					}}
				>
					<input
						type="checkbox"
						id="remember-me"
						checked={credentials.remember}
						onChange={(e) =>
							setCredentials((prev) => ({
								...prev,
								remember: e.target.checked,
							}))
						}
						style={{ cursor: "pointer", width: "24px", height: "24px" }}
					/>
					<label
						htmlFor="remember-me"
						className={styles.label}
						style={{ cursor: "pointer", margin: 0 }}
					>
						Mantener sesión iniciada
					</label>
				</div>
			</div>

			{/* Separador OAuth */}
			<div className={styles.socialDivider} role="separator">
				<div className={styles.socialDividerLine} aria-hidden="true" />
				<span className={styles.socialDividerText}>o continúa con</span>
				<div className={styles.socialDividerLine} aria-hidden="true" />
			</div>

			{/* Botones OAuth */}
			<div className={styles.socialButtons}>
				<button
					type="button"
					className={`${styles.btnSocial} ${styles.btnGoogle}`}
					onClick={() => handleSocialLogin("google")}
					aria-label="Iniciar sesión con Google"
				>
					<GoogleIcon aria-hidden="true" />
					Google
				</button>
				<button
					type="button"
					className={`${styles.btnSocial} ${styles.btnDiscord}`}
					onClick={() => handleSocialLogin("discord")}
					aria-label="Iniciar sesión con Discord"
				>
					<DiscordIcon aria-hidden="true" />
					Discord
				</button>
			</div>
			<LegalConsent />

			<p className="mt-4 italic text-sm text-gray-500
">
				Si no recuerdas tu contraseña o correo electrónico, contacta con un administrador.
			</p>

			{/* Mensaje de error */}
			{error && (
				<p className={styles.error} role="alert">
					⚠ {error}
				</p>
			)}
		</ModalLayout>
	);
}

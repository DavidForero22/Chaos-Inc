// Accesibilidad comprobada: SI

import { useState } from "react";
import api, { getCsrfCookie } from "../../api/axios";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import ModalLayout from "../ui/Modals/ModalLayout.tsx";
import styles from "../ui/Modals/ModalLayout.module.css";
import LoginModal from "../ui/Modals/AuthModal/LoginModal.tsx";
import RegisterModal from "../ui/Modals/AuthModal/RegisterModal.tsx";
import LegalConsent from "../ui/LegalConsent.tsx";
import { DiscordIcon, GoogleIcon } from "../ui/AuthIcons";
import { t } from "../../i18n/index.ts";

interface GuestNameModalProps {
	onClose: () => void;
	onSuccess: () => void;
}

const BACKEND_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

type ViewState = "menu" | "guest_input" | "login" | "register";

export default function GuestNameModal({
	onClose,
	onSuccess,
}: GuestNameModalProps) {
	const { setAuth } = useAuthStore();
	const [view, setView] = useState<ViewState>("menu");
	const [username, setUsername] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	const handleGuestSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (username.trim().length < 2) {
			setError(t("rooms:guestNameModal.escribeUnNombreDeAlMenos"));
			return;
		}

		setLoading(true);
		setError("");

		try {
			await getCsrfCookie();
			const res = await api.post("/guest-login", { username });

			setAuth(
				res.data.user.id,
				res.data.user.username,
				res.data.user.look,
				true,
				res.data.user.role,
			);

			onSuccess();
		} catch (err: any) {
			setError(err.response?.data?.message || err.response?.data?.error || t("rooms:guestNameModal.noHemosPodidoEntrarVuelveA"));
		} finally {
			setLoading(false);
		}
	};

	const handleSocialLogin = (provider: "google" | "discord") => {
		const currentPath = encodeURIComponent(window.location.pathname);
		window.location.href = `${BACKEND_URL}/auth/${provider}/redirect?return_to=${currentPath}`;
	};

	if (view === "login") {
		return (
			<LoginModal
				onClose={() => setView("menu")}
				onSwitchToRegister={() => setView("register")}
				onSuccess={onSuccess}
				isGuestFlow={true}
			/>
		);
	}

	if (view === "register") {
		return (
			<RegisterModal
				onClose={() => setView("menu")}
				onSwitchToLogin={() => setView("login")}
				onSuccess={onSuccess}
				isGuestFlow={true}
			/>
		);
	}

	if (view === "guest_input") {
		return (
			<ModalLayout
				title={t("rooms:guestNameModal.paseTemporal")}
				subtitle={t("rooms:guestNameModal.juegaSinCuentaConUnNombre")}
				onClose={() => setView("menu")}
				onSubmit={handleGuestSubmit}
				isLoading={loading}
				submitText={t("rooms:guestNameModal.entrarALaSala")}
				loadingText={t("rooms:guestNameModal.autorizando")}
				disableBackdropClick={true}
			>
				<div className={styles.fieldRow}>
					<span className={styles.annexNum} aria-hidden="true">
						1.
					</span>
					<div className={styles.fieldWrap}>
						<label
							htmlFor="guest-username"
							className={`${styles.label} ${styles.labelFirst}`}
						>{t("rooms:guestNameModal.nombreTemporal")}</label>
						<input
							id="guest-username"
							autoComplete="nickname"
							className={styles.input}
							type="text"
							placeholder={t("rooms:guestNameModal.ingresaTuNombre")}
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							required
							aria-required="true"
							aria-describedby="guest-hint"
							autoFocus
							minLength={2}
							maxLength={15}
						/>
						<p id="guest-hint" className={styles.hint}>{t("rooms:guestNameModal.losProgresosNoSeGuardaranAl")}</p>
					</div>
				</div>
				{error && (
					<p className={styles.error} role="alert" aria-live="polite">
						⚠ {error}
					</p>
				)}
			</ModalLayout>
		);
	}

	// Vista Principal del Menú
	return (
		<ModalLayout
			title={t("rooms:guestNameModal.identificacion")}
			subtitle={t("rooms:guestNameModal.necesitasUnaCuentaOUnPase")}
			onClose={onClose}
			hideSubmit={true}
		>
			<p
				className={styles.hint}
				style={{ textAlign: "center", marginBottom: "2rem" }}
			>{t("rooms:guestNameModal.paraAccederALaSalaPor")}</p>

			<div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
				{/* ── BOTONES DE INICIO Y REGISTRO ── */}
				<div style={{ display: "flex", gap: "1rem", width: "100%" }}>
					<button
						type="button"
						onClick={() => setView("login")}
						className="flex-1 px-4 py-3 bg-relleno-gris hover:brightness-90 text-white font-bold uppercase text-sm transition-all rounded-sm text-center"
					>{t("rooms:guestNameModal.iniciarSesion")}</button>
					<button
						type="button"
						onClick={() => setView("register")}
						className="flex-1 px-4 py-3 bg-relleno-gris hover:brightness-90 text-white font-bold uppercase text-sm transition-all rounded-sm text-center"
					>{t("rooms:guestNameModal.crearCuenta")}</button>
				</div>

				<div
					className={styles.socialDivider}
					role="separator"
					aria-label={t("rooms:guestNameModal.oRegistrateCon")}
				>
					<div className={styles.socialDividerLine} aria-hidden="true" />
					<span className={styles.socialDividerText}>{t("rooms:guestNameModal.oRegistrateCon")}{" "}</span>
					<div className={styles.socialDividerLine} aria-hidden="true" />
				</div>

				<div className={styles.socialButtons}>
					<button
						type="button"
						aria-label={t("rooms:guestNameModal.iniciarSesionConGoogle")}
						className={`${styles.btnSocial} ${styles.btnGoogle}`}
						onClick={() => handleSocialLogin("google")}
					>
						<GoogleIcon aria-hidden="true" />{t("rooms:guestNameModal.google")}</button>
					<button
						type="button"
						aria-label={t("rooms:guestNameModal.iniciarSesionConDiscord")}
						className={`${styles.btnSocial} ${styles.btnDiscord}`}
						onClick={() => handleSocialLogin("discord")}
					>
						<DiscordIcon aria-hidden="true" />{t("rooms:guestNameModal.discord")}</button>
				</div>

				<div
					className={styles.socialDivider}
					role="separator"
					aria-label={t("rooms:guestNameModal.oSiLoPrefieres")}
				>
					<div className={styles.socialDividerLine} aria-hidden="true" />
					<span className={styles.socialDividerText}>{t("rooms:guestNameModal.oSiLoPrefieres")}</span>
					<div className={styles.socialDividerLine} aria-hidden="true" />
				</div>

				<button
					type="button"
					onClick={() => setView("guest_input")}
					className="px-6 py-3 bg-transparent border-2 border-tinta-2 text-tinta-2 hover:border-tinta hover:text-tinta font-bold uppercase text-sm transition-all rounded-sm w-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal"
				>{t("rooms:guestNameModal.entrarComoInvitadoTemporal")}</button>
			</div>
			<LegalConsent />
		</ModalLayout>
	);
}

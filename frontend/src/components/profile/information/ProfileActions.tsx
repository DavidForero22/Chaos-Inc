// src/components/profile/ProfileActions.tsx
// Accesibilidad comprobada: SI

import { useState, useEffect, useRef } from "react";
import styles from "./ProfileActions.module.css";
import EditProfileModal from "./EditProfileModal.tsx";
import CloseSessionsModal from "./CloseSessionsModal.tsx";
import type { UserRecord } from "../../../types/user.ts";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

interface ProfileActionsProps {
	user?: UserRecord | null;
	onLogout: () => void;
	onDeleteAccount: () => void;
	onUpdateProfile: (data: any) => Promise<void>;
}

export default function ProfileActions({
	user,
	onLogout,
	onDeleteAccount,
	onUpdateProfile,
}: ProfileActionsProps) {
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [isEditModalOpen, setIsEditModalOpen] = useState(false);
	const [isCloseSessionsOpen, setIsCloseSessionsOpen] = useState(false);
	const [isUpdating, setIsUpdating] = useState(false);

	// Referencias para gestión de foco
	const confirmDeleteButtonRef = useRef<HTMLButtonElement>(null);
	const cancelDeleteButtonRef = useRef<HTMLButtonElement>(null);
	const editButtonRef = useRef<HTMLButtonElement>(null);
	const warningBoxRef = useRef<HTMLDivElement>(null);

	// Enfocar el primer botón de confirmación cuando aparece el warning
	useEffect(() => {
		if (confirmDelete && cancelDeleteButtonRef.current) {
			cancelDeleteButtonRef.current.focus();
			// Anunciar a lectores de pantalla
			const announcement = document.createElement("div");
			announcement.setAttribute("role", "status");
			announcement.setAttribute("aria-live", "polite");
			announcement.className = "sr-only";
			announcement.textContent =
				t("profile:profileActions.advertenciaEstasAPuntoDeBorrar");
			document.body.appendChild(announcement);
			setTimeout(() => announcement.remove(), 3000);
		}
	}, [confirmDelete]);

	const handleUpdateProfile = async (data: any) => {
		setIsUpdating(true);
		try {
			await onUpdateProfile(data);
			setIsEditModalOpen(false);
			// Anunciar éxito
			const announcement = document.createElement("div");
			announcement.setAttribute("role", "status");
			announcement.setAttribute("aria-live", "polite");
			announcement.className = "sr-only";
			announcement.textContent = t("profile:profileActions.perfilActualizadoCorrectamente");
			document.body.appendChild(announcement);
			setTimeout(() => announcement.remove(), 3000);
		} finally {
			setIsUpdating(false);
		}
	};

	const handleLogout = () => {
		// Anunciar antes de cerrar sesión
		const announcement = document.createElement("div");
		announcement.setAttribute("role", "status");
		announcement.setAttribute("aria-live", "polite");
		announcement.className = "sr-only";
		announcement.textContent = t("profile:profileActions.cerrandoSesion");
		document.body.appendChild(announcement);
		setTimeout(() => announcement.remove(), 1000);
		onLogout();
	};

	const handleDeleteAccount = () => {
		// Anunciar antes de borrar cuenta
		const announcement = document.createElement("div");
		announcement.setAttribute("role", "alert");
		announcement.setAttribute("aria-live", "assertive");
		announcement.className = "sr-only";
		announcement.textContent =
			t("profile:profileActions.tuCuentaEstaSiendoEliminadaEsta");
		document.body.appendChild(announcement);
		setTimeout(() => announcement.remove(), 2000);
		onDeleteAccount();
	};

	const handleKeyDownOnWarning = (e: React.KeyboardEvent) => {
		if (e.key === "Escape") {
			setConfirmDelete(false);
			// Devolver foco al botón de borrar cuenta
			const deleteButton = document.querySelector(`.${styles.actionBtnDelete}`);
			if (deleteButton instanceof HTMLButtonElement) {
				deleteButton.focus();
			}
		}
	};

	return (
		<section className={styles.card} aria-labelledby="actions-heading">
			<h2 id="actions-heading" className={styles.cardTitle}>{t("profile:profileActions.datosYSesion")}</h2>
			<p className={styles.cardText}>{t("profile:profileActions.cambiaTuNombreTuCorreoO")}</p>

			<div className={styles.actionsRow} role="group" aria-label={t("profile:profileActions.accionesDePerfil")}>
				<button
					ref={editButtonRef}
					type="button"
					className="ar-btn ar-btn--sm"
					onClick={() => setIsEditModalOpen(true)}
					aria-haspopup="dialog"
				>{t("profile:profileActions.editarPerfil")}</button>
				<button
					type="button"
					className="ar-btn ar-btn--sm ar-btn--sec"
					onClick={handleLogout}
				>{t("profile:profileActions.cerrarSesion")}</button>
				<button
					type="button"
					className="ar-btn ar-btn--sm ar-btn--sec"
					onClick={() => setIsCloseSessionsOpen(true)}
					aria-haspopup="dialog"
				>{t("profile:profileActions.cerrarTodasLasSesiones")}</button>
			</div>

			<div className={styles.dangerZone}>
				{!confirmDelete ? (
					<>
						<p className={styles.cardText}><RichText text="profile:profileActions.borrarLaCuentaEliminaTusDatos" parts={[<strong />]} /></p>
						<button
							type="button"
							className={`ar-btn ar-btn--sm ar-btn--peligro ${styles.actionBtnDelete}`}
							onClick={() => setConfirmDelete(true)}
						>{t("profile:profileActions.borrarCuenta")}</button>
					</>
				) : (
					<div
						ref={warningBoxRef}
						className={styles.warningBox}
						role="alertdialog"
						aria-labelledby="warning-title"
						aria-describedby="warning-description"
						aria-modal="true"
						onKeyDown={handleKeyDownOnWarning}
					>
						<p id="warning-title" className={styles.warningTitle}>{t("profile:profileActions.seguroQueQuieresBorrarTuCuenta")}</p>
						<p id="warning-description" className={styles.cardText}><RichText text="profile:profileActions.estaAccionEsIrreversibleSe" parts={[<strong />]} /></p>
						<div
							className={styles.actionsRow}
							role="group"
							aria-label={t("profile:profileActions.opcionesDeConfirmacion")}
						>
							<button
								ref={cancelDeleteButtonRef}
								type="button"
								className="ar-btn ar-btn--sm ar-btn--sec"
								onClick={() => setConfirmDelete(false)}
							>{t("profile:profileActions.cancelar")}</button>
							<button
								ref={confirmDeleteButtonRef}
								type="button"
								className={`ar-btn ar-btn--sm ${styles.confirmDelete}`}
								onClick={handleDeleteAccount}
							>{t("profile:profileActions.siBorrarMiCuenta")}</button>
						</div>
					</div>
				)}
			</div>

			{isCloseSessionsOpen && user && (
				<CloseSessionsModal
					hasPassword={user.hasPassword !== false}
					onClose={() => setIsCloseSessionsOpen(false)}
				/>
			)}

			{isEditModalOpen && user && (
				<EditProfileModal
					user={user}
					onClose={() => setIsEditModalOpen(false)}
					onSubmit={handleUpdateProfile}
					isLoading={isUpdating}
				/>
			)}
		</section>
	);
}

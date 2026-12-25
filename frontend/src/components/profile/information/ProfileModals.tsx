// src/components/profile/ProfileModals.tsx
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useProfileStore } from "../../../store/profile/useProfileStore.tsx";
import ModalLayout from "../../ui/Modals/ModalLayout.tsx";
import styles from "./UserInfo.module.css";
import GalleryModal from "./gallery/GalleryModal.tsx";
import { t } from "../../../i18n/index.ts";

export default function ProfileModals() {
	// ── Store del perfil ──
	const showUnlinkModal = useProfileStore((s) => s.showUnlinkModal);
	const setShowUnlinkModal = useProfileStore((s) => s.setShowUnlinkModal);
	const providerToUnlink = useProfileStore((s) => s.providerToUnlink);
	const showForcePasswordModal = useProfileStore(
		(s) => s.showForcePasswordModal,
	);
	const unlinkPassword = useProfileStore((s) => s.unlinkPassword);
	const unlinkPasswordError = useProfileStore((s) => s.unlinkPasswordError);
	const showRemoveFriendModal = useProfileStore((s) => s.showRemoveFriendModal);
	const setShowRemoveFriendModal = useProfileStore(
		(s) => s.setShowRemoveFriendModal,
	);
	const userRecord = useProfileStore((s) => s.userRecord);

	// ── Acciones del store ──
	const confirmUnlink = useProfileStore((s) => s.confirmUnlink);
	const closeForcePasswordModal = useProfileStore(
		(s) => s.closeForcePasswordModal,
	);
	const setUnlinkPassword = useProfileStore((s) => s.setUnlinkPassword);
	const removeFriend = useProfileStore((s) => s.removeFriend);

	const showGalleryModal = useProfileStore((s) => s.showGalleryModal);
	const setShowGalleryModal = useProfileStore((s) => s.setShowGalleryModal);

	// ── Auth store (datos del usuario actual) ──
	const { user: myUser } = useAuthStore();

	// ── Datos derivados ──
	const notMyProfile = useProfileStore((s) => s.notMyProfile);
	const displayUser = notMyProfile ? userRecord?.username : myUser;

	return (
		<>
			{/* ── MODAL DE DESVINCULAR CUENTA ── */}
			{showUnlinkModal && (
				<ModalLayout
					title={t("profile:profileModals.desvincularCuenta")}
					danger={t("profile:profileModals.precaucion")}
					subtitle={t("profile:profileModals.seguroQueQuieresQuitar", { providerToUnlink: providerToUnlink?.toUpperCase() })}
					onClose={() => setShowUnlinkModal(false)}
					onSubmit={(e) => {
						e.preventDefault();
						confirmUnlink();
					}}
					submitText={t("profile:profileModals.desvincular")}
					loadingText={t("profile:profileModals.procesando")}
				>
					<div className="py-2 text-center text-sm font-mono text-gray-700">
						<p>{t("profile:profileModals.siDesvinculasEstaCuentaYaNo")}</p>
					</div>
				</ModalLayout>
			)}

			{/* ── MODAL DE CONTRASEÑA FORZADA ── */}
			{showForcePasswordModal && (
				<ModalLayout
					title={t("profile:profileModals.accionRequerida")}
					subtitle={t("profile:profileModals.estableceUnaContrasenaDe")}
					onClose={closeForcePasswordModal}
					onSubmit={(e) => {
						e.preventDefault();
						confirmUnlink();
					}}
					submitText={t("profile:profileModals.guardarYDesvincular")}
					loadingText={t("profile:profileModals.procesando")}
				>
					<div className="flex flex-col gap-4 py-2">
						<div
							className="border-2 border-[#d32f2f] bg-[#d32f2f]/10 p-3"
							role="alert"
							aria-live="assertive"
						>
							<p className="text-sm font-bold text-[#b71c1c] text-justify font-mono leading-tight">{t("profile:profileModals.alertaEstaEsTuUltimaCuenta", { providerToUnlink: providerToUnlink?.toUpperCase() })}</p>
						</div>
						<div className={styles.formGroup}>
							<label className={styles.label} htmlFor="security-password">{t("profile:profileModals.nuevaContrasena")}</label>
							<input
								id="security-password"
								autoComplete="new-password"
								type="password"
								className={`${styles.input} ${unlinkPasswordError ? "border-[#d32f2f]" : ""}`}
								value={unlinkPassword}
								onChange={(e) => setUnlinkPassword(e.target.value)}
								placeholder={t("profile:profileModals.minimo8Caracteres")}
								required
								minLength={8}
								aria-describedby={
									unlinkPasswordError ? "password-error" : undefined
								}
							/>
							{unlinkPasswordError && (
								<p
									id="password-error"
									className="text-[#d32f2f] text-xs font-bold mt-1 font-mono"
									role="alert"
								>
									{unlinkPasswordError}
								</p>
							)}
						</div>
					</div>
				</ModalLayout>
			)}

			{/* ── MODAL CONFIRMAR ELIMINAR AMIGO ── */}
			{showRemoveFriendModal && (
				<ModalLayout
					title={t("profile:profileModals.quitarAmigo")}
					danger
					subtitle={t("profile:profileModals.seguroQueQuieresEliminarADe", { displayUser })}
					onClose={() => setShowRemoveFriendModal(false)}
					onSubmit={(e) => {
						e.preventDefault();
						if (userRecord?.id) {
							removeFriend(userRecord.id);
						}
					}}
					submitText={t("profile:profileModals.eliminar")}
					loadingText={t("profile:profileModals.eliminando")}
				>
					<div className="py-2 text-center text-sm font-mono text-gray-700">
						<p>{t("profile:profileModals.estaAccionNoSePuedeDeshacer")}</p>
					</div>
				</ModalLayout>
			)}

			{/* Modal de galería */}
			{showGalleryModal && (
				<GalleryModal onClose={() => setShowGalleryModal(false)} />
			)}
		</>
	);
}

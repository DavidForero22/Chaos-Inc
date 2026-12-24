// src/components/profile/ProfileModals.tsx
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useProfileStore } from "../../../store/profile/useProfileStore.tsx";
import ModalLayout from "../../ui/Modals/ModalLayout.tsx";
import styles from "./UserInfo.module.css";
import GalleryModal from "./gallery/GalleryModal.tsx";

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
					title="Desvincular cuenta"
					danger="Precaución"
					subtitle={`¿Seguro que quieres quitar ${providerToUnlink?.toUpperCase()}?`}
					onClose={() => setShowUnlinkModal(false)}
					onSubmit={(e) => {
						e.preventDefault();
						confirmUnlink();
					}}
					submitText="Desvincular"
					loadingText="Procesando..."
				>
					<div className="py-2 text-center text-sm font-mono text-gray-700">
						<p>
							Si desvinculas esta cuenta, ya no podrás iniciar sesión usándola.
						</p>
					</div>
				</ModalLayout>
			)}

			{/* ── MODAL DE CONTRASEÑA FORZADA ── */}
			{showForcePasswordModal && (
				<ModalLayout
					title="Acción requerida"
					subtitle="Establece una contraseña de seguridad"
					onClose={closeForcePasswordModal}
					onSubmit={(e) => {
						e.preventDefault();
						confirmUnlink();
					}}
					submitText="Guardar y Desvincular"
					loadingText="Procesando..."
				>
					<div className="flex flex-col gap-4 py-2">
						<div
							className="border-2 border-[#d32f2f] bg-[#d32f2f]/10 p-3"
							role="alert"
							aria-live="assertive"
						>
							<p className="text-sm font-bold text-[#b71c1c] text-justify font-mono leading-tight">
								ALERTA: Esta es tu última cuenta vinculada y no tienes una
								contraseña establecida. Si desvinculas{" "}
								{providerToUnlink?.toUpperCase()} ahora, perderás el acceso a
								esta cuenta.
							</p>
						</div>
						<div className={styles.formGroup}>
							<label className={styles.label} htmlFor="security-password">
								NUEVA CONTRASEÑA
							</label>
							<input
								id="security-password"
								autoComplete="new-password"
								type="password"
								className={`${styles.input} ${unlinkPasswordError ? "border-[#d32f2f]" : ""}`}
								value={unlinkPassword}
								onChange={(e) => setUnlinkPassword(e.target.value)}
								placeholder="Mínimo 8 caracteres"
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
					title="Quitar amigo"
					danger
					subtitle={`¿Seguro que quieres eliminar a ${displayUser} de tus amigos?`}
					onClose={() => setShowRemoveFriendModal(false)}
					onSubmit={(e) => {
						e.preventDefault();
						if (userRecord?.id) {
							removeFriend(userRecord.id);
						}
					}}
					submitText="Eliminar"
					loadingText="Eliminando..."
				>
					<div className="py-2 text-center text-sm font-mono text-gray-700">
						<p>Esta acción no se puede deshacer.</p>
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

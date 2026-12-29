// src/components/profile/information/ProfileHeader.tsx
// Cabecera del perfil: foto, nombre, nivel y acciones principales.

import { lazy, Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { FaFlag, FaFolderOpen, FaPen, FaRegImage } from "react-icons/fa";
import { IoPersonAddSharp, IoPersonRemove } from "react-icons/io5";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useProfileStore } from "../../../store/profile/useProfileStore";
import { getAchievementProgress } from "../../../utils/achievementProgress";
import { getLevelProgress, getRankLabel } from "../../../utils/experience";
import PlatinumTrophy from "./honor/PlatinumTrophy";
import styles from "./ProfileHeader.module.css";
import { frameOf, Photo } from "../../character/Photo";
import { EditCharacterButton } from "../../character/EditCharacterButton";
import { Coin } from "../../character/Coin";
import { toLook } from "../../character/pieces";
import { saveLook } from "../../character/saveLook";
import { ShopButton } from "../../shop/ShopButton";
import { useToastStore } from "../../../store/ui/useToastStore";
import ReportPlayerDialog from "../../report/ReportPlayerDialog";
import { ControlRoomCtx } from "../../admin/control/context";
import { t } from "../../../i18n";
import { formatDate, formatNumber } from "../../../i18n/format.ts";

// Solo se descarga cuando un administrador lo abre
const DossierPanel = lazy(() => import("../../admin/control/DossierPanel"));

/** La placa del nivel cambia de material cada 10 niveles */
const MATERIALS = ["cardboard", "plastic", "wood", "steel", "marble"];

function formatJoinedAt(date?: string | null) {
	if (!date) return null;
	return formatDate(date, {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

export default function ProfileHeader() {
	// ── Store del perfil ──
	const notMyProfile = useProfileStore((s) => s.notMyProfile);
	const userRecord = useProfileStore((s) => s.userRecord);
	const isFriend = useProfileStore((s) => s.isFriend);
	const isSendingRequest = useProfileStore((s) => s.isSendingRequest);
	const hasSentRequest = useProfileStore((s) => s.pendingSent.some((r) => String(r.user.id) === String(s.userId)));
	const hasInvitedMe = useProfileStore((s) => s.pendingReceived.some((r) => String(r.user.id) === String(s.userId)));
	const acceptRequest = useProfileStore((s) => s.acceptRequest);
	const sendFriendRequest = useProfileStore((s) => s.sendFriendRequest);
	const setShowRemoveFriendModal = useProfileStore(
		(s) => s.setShowRemoveFriendModal,
	);
	const setShowGalleryModal = useProfileStore((s) => s.setShowGalleryModal);

	// ── Auth store ──
	const {
		user: myUser,
		look: myLook,
		role: myRole,
		joinedAt: myJoinedAt,
	} = useAuthStore();

	const myId = useAuthStore((s) => s.id);
	const refreshProfile = useProfileStore((s) => s.refreshProfile);
	const [reporting, setReporting] = useState(false);
	const [dossierOpen, setDossierOpen] = useState(false);

	// ── Datos derivados ──
	const displayUser = (notMyProfile ? userRecord?.username : myUser) ?? "";
	const look = notMyProfile ? userRecord?.look : myLook;
	const displayRole = notMyProfile ? userRecord?.role : myRole;
	const joinedAt = formatJoinedAt(
		notMyProfile ? userRecord?.joinedAt : (userRecord?.joinedAt ?? myJoinedAt),
	);

	const { level, xpCurrent, xpNeeded, percent, isMaxLevel } = getLevelProgress(
		userRecord?.totalXp ?? 0,
	);
	const rank = getRankLabel(level);
	const hasPlatinum = getAchievementProgress(userRecord?.achievements).rank === "platinum";

	/** Desde la tienda se pone en el momento */
	const wear = async (piece: string, value: string) => {
		try {
			await saveLook(toLook({ ...toLook(myLook), [piece]: value }));
		} catch (err: any) {
			useToastStore.getState().showToast(err.response?.data?.message || t("character:characterEditor.noSeHaPodidoGuardarTu"), "danger");
		}
	};

	// La polaroid es el marco por defecto; cualquier otro ocupa su sitio
	const isFramed = frameOf(look) !== "base";
	const photo = <Photo look={look} frame={isFramed ? "full" : "none"} className={styles.photo} />;

	return (
		<header className={`${styles.header} ${hasPlatinum ? styles.withTrophy : ""}`}>
			<div className={isFramed ? styles.framed : styles.polaroid}>
				{!isFramed && <span className={styles.pin} aria-hidden="true" />}
				{notMyProfile ? (
					<div role="img" aria-label={t("profile:profileHeader.personajeDe", { displayUser })}>
						{photo}
					</div>
				) : (
					<EditCharacterButton className={styles.photoButton} label={t("profile:profileHeader.editarPersonaje")}>
						{photo}
					</EditCharacterButton>
				)}
			</div>

			<div className={styles.data}>
				{joinedAt && (
					<p className={styles.kicker}>{t("profile:profileHeader.fichaDeEmpleadoAlta", { joinedAt })}</p>
				)}
				<div className={styles.nameRow}>
					<h1 id="profile-heading" className={styles.name}>
						{displayUser}
					</h1>
					{displayRole === "admin" && (
						<span className={styles.roleBadge}>{t("profile:profileHeader.admin")}</span>
					)}
				</div>

				<div className={styles.plate} data-material={MATERIALS[Math.min(MATERIALS.length, Math.ceil(level / 10)) - 1]}>
					<span className={styles.levelNumber} aria-hidden="true">
						<small>{t("profile:profileHeader.nivel")}</small>
						{level}
					</span>
					<div className={styles.levelInfo}>
						<strong className={styles.rank}>
							<span className="sr-only">{t("profile:profileHeader.nivel2", { level })}{" "}</span>
							{rank}
						</strong>
						<div
							className={styles.bar}
							role="progressbar"
							aria-valuenow={isMaxLevel ? 100 : xpCurrent}
							aria-valuemin={0}
							aria-valuemax={isMaxLevel ? 100 : xpNeeded}
							aria-label={
								isMaxLevel
									? t("profile:profileHeader.nivelMaximoAlcanzado")
									: t("profile:profileHeader.progresoAlNivel", { level: level + 1 })
							}
						>
							<i style={{ width: `${percent}%` }} />
						</div>
						<span className={styles.xp}>
							{isMaxLevel ? t("profile:profileHeader.nivelMaximoAlcanzado") : t("profile:profileHeader.xp", { xpCurrent, xpNeeded })}
						</span>
					</div>
				</div>

				<div className={styles.actions}>
					{notMyProfile ? (
						isFriend ? (
							<button
								type="button"
								className="ar-btn ar-btn--sm ar-btn--peligro"
								onClick={() => setShowRemoveFriendModal(true)}
								disabled={isSendingRequest}
							>
								<IoPersonRemove aria-hidden="true" />{" "}{t("profile:profileHeader.quitarDeAmigos")}</button>
						) : hasInvitedMe && userRecord ? (
							<button type="button" className="ar-btn ar-btn--sm" onClick={() => acceptRequest(userRecord.id)}>
								<IoPersonAddSharp aria-hidden="true" />{" "}{t("profile:profileHeader.aceptarSolicitud")}</button>
						) : hasSentRequest ? (
							<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" disabled>{t("profile:profileHeader.solicitudEnviada")}</button>
						) : (
							<button
								type="button"
								className="ar-btn ar-btn--sm"
								onClick={sendFriendRequest}
								disabled={isSendingRequest}
							>
								<IoPersonAddSharp aria-hidden="true" />{" "}{t("profile:profileHeader.anadirAmigo")}</button>
						)
					) : (
						<>
							<EditCharacterButton className="ar-btn ar-btn--sm">
								<FaPen aria-hidden="true" />{" "}{t("profile:profileHeader.editarPersonaje")}</EditCharacterButton>
							<ShopButton className="ar-btn ar-btn--sm ar-btn--sec" look={myLook} onWear={wear} onToggle={(isOpen) => !isOpen && refreshProfile()}>
								<Coin className={styles.coin} /> {t("profile:profileHeader.tienda")}
								{userRecord?.coins !== undefined && (
									<span>
										{formatNumber(userRecord.coins)} <span className="sr-only">{t("profile:profileHeader.monedas")}</span>
									</span>
								)}
							</ShopButton>
							<button
								type="button"
								className="ar-btn ar-btn--sm ar-btn--sec"
								onClick={() => setShowGalleryModal(true)}
							>
								<FaRegImage aria-hidden="true" />{" "}{t("profile:profileHeader.galeria")}</button>
						</>
					)}
					{notMyProfile && myId && userRecord && (
						<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => setReporting(true)}>
							<FaFlag aria-hidden="true" />{" "}{t("profile:profileHeader.denunciar")}</button>
					)}
					{notMyProfile && myRole === "admin" && userRecord && (
						<button
							type="button"
							className="ar-btn ar-btn--sm ar-btn--sec"
							onClick={() => setDossierOpen(true)}
							aria-haspopup="dialog"
						>
							<FaFolderOpen aria-hidden="true" />{" "}{t("profile:profileHeader.expediente")}</button>
					)}
				</div>
				{reporting && userRecord && (
					<ReportPlayerDialog
						reportedName={userRecord.username}
						reportedUserId={userRecord.id}
						onClose={() => setReporting(false)}
					/>
				)}
				{dossierOpen &&
					userRecord &&
					createPortal(
						// Lo que se cambie en el expediente se ve al momento en el perfil
						<ControlRoomCtx.Provider
							value={{ openDossier: () => {}, goTo: () => {}, refreshBadges: () => {}, changed: refreshProfile, version: 0 }}
						>
							<Suspense fallback={null}>
								<DossierPanel userId={userRecord.id} onClose={() => setDossierOpen(false)} />
							</Suspense>
						</ControlRoomCtx.Provider>,
						document.body,
					)}
			</div>

			{hasPlatinum && <PlatinumTrophy />}
		</header>
	);
}

// src/components/profile/information/ProfileHeader.tsx
// Cabecera del perfil: polaroid, nombre, nivel y acciones principales.

import { useRef, useState } from "react";
import { FaFlag, FaRegImage } from "react-icons/fa";
import { IoPersonAddSharp, IoPersonRemove } from "react-icons/io5";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useProfileStore } from "../../../store/profile/useProfileStore";
import { getLevelProgress, getRankLabel } from "../../../utils/experience";
import styles from "./ProfileHeader.module.css";
import ReportPlayerDialog from "../../report/ReportPlayerDialog";

function formatJoinedAt(date?: string | null) {
	if (!date) return null;
	return new Date(date).toLocaleDateString("es-ES", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

export default function ProfileHeader() {
	// ── Store del perfil ──
	const notMyProfile = useProfileStore((s) => s.notMyProfile);
	const userRecord = useProfileStore((s) => s.userRecord);
	const isUploading = useProfileStore((s) => s.isUploading);
	const isFriend = useProfileStore((s) => s.isFriend);
	const isSendingRequest = useProfileStore((s) => s.isSendingRequest);
	const handleAvatarClick = useProfileStore((s) => s.handleAvatarClick);
	const handleFileChange = useProfileStore((s) => s.handleFileChange);
	const sendFriendRequest = useProfileStore((s) => s.sendFriendRequest);
	const setShowRemoveFriendModal = useProfileStore(
		(s) => s.setShowRemoveFriendModal,
	);
	const setShowGalleryModal = useProfileStore((s) => s.setShowGalleryModal);

	// ── Auth store ──
	const {
		user: myUser,
		avatar: myAvatar,
		role: myRole,
		joinedAt: myJoinedAt,
		socialAccounts: mySocialAccounts,
	} = useAuthStore();

	const myId = useAuthStore((s) => s.id);
	const [reporting, setReporting] = useState(false);

	// ── Datos derivados ──
	const displayUser = (notMyProfile ? userRecord?.username : myUser) ?? "";
	const displayAvatar = notMyProfile ? userRecord?.avatar : myAvatar;
	const displayRole = notMyProfile ? userRecord?.role : myRole;
	const joinedAt = formatJoinedAt(
		notMyProfile ? userRecord?.joinedAt : (userRecord?.joinedAt ?? myJoinedAt),
	);
	const socialAccounts = notMyProfile
		? userRecord?.socialAccounts
		: mySocialAccounts;
	const hasSocialAccounts = !!socialAccounts && socialAccounts.length > 0;

	const { level, xpCurrent, xpNeeded, percent, isMaxLevel } = getLevelProgress(
		userRecord?.totalXp ?? 0,
	);
	const rank = getRankLabel(level);

	// Si la imagen del avatar falla, se muestran las iniciales
	const [brokenAvatar, setBrokenAvatar] = useState<string | null>(null);
	const showImage = !!displayAvatar && brokenAvatar !== displayAvatar;
	const initials = displayUser.slice(0, 2).toUpperCase() || "?";

	const fileInputRef = useRef<HTMLInputElement>(null);
	const changePhoto = () => {
		if (notMyProfile) return;
		if (hasSocialAccounts) handleAvatarClick();
		else fileInputRef.current?.click();
	};

	const photo = (
		<span className={styles.photo}>
			{isUploading ? (
				<span className={styles.initials} role="status">
					…
				</span>
			) : showImage ? (
				<img
					src={displayAvatar!}
					alt=""
					referrerPolicy="no-referrer"
					onError={() => setBrokenAvatar(displayAvatar ?? null)}
				/>
			) : (
				<span className={styles.initials} aria-hidden="true">
					{initials}
				</span>
			)}
		</span>
	);

	return (
		<header className={styles.header}>
			<div className={styles.polaroid}>
				<span className={styles.pin} aria-hidden="true" />
				{notMyProfile ? (
					<div role="img" aria-label={`Foto de ${displayUser}`}>
						{photo}
					</div>
				) : (
					<>
						<button
							type="button"
							className={styles.photoButton}
							onClick={changePhoto}
							aria-label="Cambiar foto de perfil"
							title="Cambiar foto de perfil"
						>
							{photo}
							<span className={styles.photoHint} aria-hidden="true">
								cambiar foto
							</span>
						</button>
						<input
							type="file"
							ref={fileInputRef}
							hidden
							accept="image/jpeg, image/png, image/webp"
							onChange={handleFileChange}
							tabIndex={-1}
						/>
					</>
				)}
			</div>

			<div className={styles.data}>
				{joinedAt && (
					<p className={styles.kicker}>Ficha de empleado · Alta {joinedAt}</p>
				)}
				<div className={styles.nameRow}>
					<h1 id="profile-heading" className={styles.name}>
						{displayUser}
					</h1>
					{displayRole === "admin" && (
						<span className={styles.roleBadge}>Admin</span>
					)}
				</div>

				<div className={styles.level}>
					<span className={styles.levelChip} aria-hidden="true">
						{level}
						<small>Nivel</small>
					</span>
					<div className={styles.levelInfo}>
						<div className={styles.levelText}>
							<span>
								<span className="sr-only">Nivel {level}, </span>
								{rank}
							</span>
							{!isMaxLevel && (
								<span>
									{xpCurrent} / {xpNeeded} XP
								</span>
							)}
						</div>
						<div
							className={styles.bar}
							role="progressbar"
							aria-valuenow={isMaxLevel ? 100 : xpCurrent}
							aria-valuemin={0}
							aria-valuemax={isMaxLevel ? 100 : xpNeeded}
							aria-label={
								isMaxLevel
									? "Nivel máximo alcanzado"
									: `Progreso al nivel ${level + 1}`
							}
						>
							<i style={{ width: `${percent}%` }} />
						</div>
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
								<IoPersonRemove aria-hidden="true" /> Quitar de amigos
							</button>
						) : (
							<button
								type="button"
								className="ar-btn ar-btn--sm"
								onClick={sendFriendRequest}
								disabled={isSendingRequest}
							>
								<IoPersonAddSharp aria-hidden="true" /> Añadir a amigos
							</button>
						)
					) : (
						<button
							type="button"
							className="ar-btn ar-btn--sm"
							onClick={() => setShowGalleryModal(true)}
						>
							<FaRegImage aria-hidden="true" /> Galería
						</button>
					)}
					{notMyProfile && myId && userRecord && (
						<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => setReporting(true)}>
							<FaFlag aria-hidden="true" /> Denunciar
						</button>
					)}
				</div>
				{reporting && userRecord && (
					<ReportPlayerDialog
						reportedName={userRecord.username}
						reportedUserId={userRecord.id}
						onClose={() => setReporting(false)}
					/>
				)}
			</div>
		</header>
	);
}

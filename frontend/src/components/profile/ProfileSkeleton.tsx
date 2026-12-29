// src/components/profile/ProfileSkeleton.tsx
// El perfil mientras carga, con las medidas de ProfileHeader y ProfileAchievements para que nada salte al llegar.

import { useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { Skel, SkeletonRegion } from "../ui/Skeleton/Skeleton";
import styles from "./ProfileSkeleton.module.css";
import { t } from "../../i18n";

/** Los logros que hay, para que la rejilla ocupe lo mismo */
const ACHIEVEMENT_COUNT = 46;

export function ProfileSkeleton() {
	const { pathname } = useLocation();
	const myId = useAuthStore((s) => s.id);
	// En el propio hay un botón y una pestaña más
	const isMine = pathname === "/profile" || pathname === `/profile/${myId}`;
	const buttons = isMine ? [186, 125, 111] : [160, 130];
	const tabs = isMine ? [57, 55, 101, 76, 57] : [57, 55, 101, 76];

	return (
		<SkeletonRegion label={t("common:skeleton.cargandoPerfil")} className={styles.profile}>
			<div className={styles.header}>
				<div className={styles.polaroid}>
					<Skel h="auto" className={styles.photo} />
				</div>
				<div className={styles.title}>
					<Skel w={306} h={12} />
					<Skel w={210} h={46} className={styles.name} />
				</div>
				<Skel w="auto" h={108} className={styles.plate} />
				<div className={styles.actions}>
					{buttons.map((w) => (
						<Skel key={w} w={w} h={47} />
					))}
				</div>
			</div>

			<div className={styles.tabs}>
				{tabs.map((w, i) => (
					<span key={i} className={styles.tab}>
						<Skel w={w} h={12} />
					</span>
				))}
			</div>

			<div className={styles.folder}>
				<div className={styles.frame}>
					<div className={styles.head}>
						<Skel w={84} h={27} />
						<Skel w={276} h="auto" className={styles.filters} />
					</div>
					<div className={styles.grid}>
						{Array.from({ length: ACHIEVEMENT_COUNT }, (_, i) => (
							<Skel key={i} h="auto" className={styles.sticker} />
						))}
					</div>
					<Skel w="min(340px, 90%)" h={14} className={styles.detail} />
					<Skel h={12} />
				</div>
			</div>
		</SkeletonRegion>
	);
}

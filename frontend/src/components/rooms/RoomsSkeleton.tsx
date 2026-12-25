// src/components/rooms/RoomsSkeleton.tsx
// Las salas mientras se consultan: bloques de papel con brillo, como en el perfil y la clasificación.

import { Skel, SkeletonRegion } from "../ui/Skeleton/Skeleton";
import page from "../../pages/rooms/RoomsPage.module.css";
import styles from "./RoomList.module.css";
import { t } from "../../i18n";

export function RoomsSkeleton() {
	return (
		<SkeletonRegion label={t("rooms:roomsSkeleton.consultandoSalas")} className={`${styles.corridor} ${styles.loading}`}>
			{[72, 64, 56].map((name) => (
				<div key={name} className={styles.room} aria-hidden="true">
					<Skel h="auto" className={styles.skelWindow} />
					<div className={styles.info}>
						<Skel w={`${name}%`} h={22} />
						<Skel w="88%" h={13} />
						<Skel w="54%" h={13} />
						<Skel h={46} className={styles.skelButton} />
					</div>
				</div>
			))}
		</SkeletonRegion>
	);
}

/** Mientras se descarga la página: la misma cabecera, para que nada salte al llegar */
export function RoomsPageSkeleton() {
	return (
		<div className="pb-6">
			<div className={page.top}>
				<h1 className={`ar-titulo ${page.title}`}>{t("rooms:roomsSkeleton.salas")}</h1>
				<Skel h={50} className={page.search} style={{ border: 0 }} />
				<Skel w={205} h={54} />
			</div>
			<RoomsSkeleton />
		</div>
	);
}

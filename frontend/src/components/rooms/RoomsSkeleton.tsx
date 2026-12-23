// src/components/rooms/RoomsSkeleton.tsx
// El pasillo mientras se consultan las salas: siluetas a la mesa y luces que se van encendiendo.

import { Skel, SkeletonRegion } from "../ui/Skeleton/Skeleton";
import page from "../../pages/rooms/RoomsPage.module.css";
import styles from "./RoomList.module.css";

const Silhouette = () => (
	<svg className={styles.silhouette} viewBox="0 0 100 110" aria-hidden="true">
		<circle cx="50" cy="36" r="25" />
		<path d="M6 110Q6 66 50 66T94 110Z" />
	</svg>
);

export function RoomsSkeleton() {
	return (
		<SkeletonRegion label="Consultando salas" className={`${styles.corridor} ${styles.loading}`}>
			{[3, 2, 3].map((people, i) => (
				<div key={i} className={styles.room} aria-hidden="true">
					<div className={styles.window}>
						{Array.from({ length: people }, (_, p) => (
							<Silhouette key={p} />
						))}
					</div>
					<div className={styles.info}>
						<Skel w={`${72 - i * 8}%`} h={22} />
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
				<h1 className={`ar-titulo ${page.title}`}>Salas</h1>
				<Skel h={50} className={page.search} style={{ border: 0 }} />
				<Skel w={205} h={54} />
			</div>
			<RoomsSkeleton />
		</div>
	);
}

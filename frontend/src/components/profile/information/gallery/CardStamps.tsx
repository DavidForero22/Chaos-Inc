// src/components/profile/information/gallery/CardStamps.tsx

import styles from "./CardStamps.module.css";
import type { GalleryItem } from "../../../../types/gallery";
import { t } from "../../../../i18n";

export function CardStamps({ item }: { item: GalleryItem }) {
	return (
		<div className={styles.stamps}>
			<span className={styles.stamp}>{item.kind}</span>
			{item.target && (
				<span className={`${styles.stamp} ${styles.target}`}>
					{item.target}
				</span>
			)}
			{item.chaotic && (
				<span className={`${styles.stamp} ${styles.chaotic}`}>{t("profile:cardStamps.caotica")}</span>
			)}
		</div>
	);
}

// src/components/profile/information/gallery/GalleryGrid.tsx

import type { Ref } from "react";
import type { GalleryItem } from "../../../../types/gallery";
import GalleryImage from "./GalleryImage";
import LockIcon from "./LockIcon";
import styles from "./GalleryGrid.module.css";
import { t } from "../../../../i18n";

interface GalleryGridProps {
	items: GalleryItem[];
	/** Número de cada elemento dentro de su sección completa */
	numberOf: (item: GalleryItem) => number;
	selectedId: string | null;
	isNew: (item: GalleryItem) => boolean;
	onSelect: (item: GalleryItem) => void;
	gridRef: Ref<HTMLDivElement>;
}

export default function GalleryGrid({
	items,
	numberOf,
	selectedId,
	isNew,
	onSelect,
	gridRef,
}: GalleryGridProps) {
	const wide = items[0]?.tab !== "cards";

	return (
		<div ref={gridRef} className={`${styles.grid} ${wide ? styles.wide : ""}`}>
			{items.map((item) => {
				const selected = item.id === selectedId;
				const locked = !item.unlocked;
				return (
					<button
						key={item.id}
						type="button"
						data-item={item.id}
						className={[
							styles.item,
							locked ? styles.locked : "",
							item.chaotic && !locked ? styles.chaotic : "",
							selected ? styles.selected : "",
						]
							.filter(Boolean)
							.join(" ")}
						aria-pressed={selected}
						onClick={() => onSelect(item)}
					>
						<span className={styles.picture}>
							{locked ? (
								<LockIcon size={24} />
							) : (
								<GalleryImage
									item={item}
									sizes="(max-width: 767px) 45vw, 260px"
								/>
							)}
						</span>
						<span className={styles.name}>{item.name}</span>
						<span className={styles.number}>{t("profile:galleryGrid.n", { value: String(numberOf(item)).padStart(2, "0") })}</span>
						{isNew(item) && <span className={styles.new}>{t("profile:galleryGrid.nueva")}</span>}
					</button>
				);
			})}
		</div>
	);
}

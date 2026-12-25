// src/components/profile/information/gallery/GalleryDetail.tsx

import type { GalleryItem } from "../../../../types/gallery";
import { CardStamps } from "./CardStamps";
import GalleryImage from "./GalleryImage";
import LockIcon from "./LockIcon";
import styles from "./GalleryDetail.module.css";
import { RichText } from "../../../../i18n/RichText.tsx";
import { t } from "../../../../i18n";
import { formatDate } from "../../../../i18n/format.ts";

interface GalleryDetailProps {
	item: GalleryItem;
	position: number;
	total: number;
	onStep: (delta: number) => void;
	onOpenViewer: () => void;
	/** Solo en móvil, donde la ficha ocupa toda la hoja */
	onBack?: () => void;
}

function formatDiscovery(iso: string) {
	const date = new Date(iso);
	const sameYear = date.getFullYear() === new Date().getFullYear();
	return formatDate(date, {
		day: "numeric",
		month: "long",
		year: sameYear ? undefined : "numeric",
	});
}

export default function GalleryDetail({
	item,
	position,
	total,
	onStep,
	onOpenViewer,
	onBack,
}: GalleryDetailProps) {
	const isCard = item.tab === "cards";
	const canZoom = item.unlocked && !isCard && item.images.length > 0;

	const photoClass = [
		styles.photo,
		isCard ? "" : styles.wide,
		item.unlocked ? "" : styles.locked,
		item.unlocked && item.chaotic ? styles.chaotic : "",
	]
		.filter(Boolean)
		.join(" ");

	const image = (
		<GalleryImage
			item={item}
			sizes="(max-width: 767px) 90vw, 390px"
			alt={item.name}
		/>
	);

	return (
		<div className={styles.detail}>
			{onBack && (
				<button type="button" className={styles.back} onClick={onBack}><RichText text="profile:galleryDetail.volverAlAlbum" parts={[<span aria-hidden="true" />]} /></button>
			)}

			<div className={styles.scroll} key={`${item.tab}-${item.id}`}>
				{canZoom ? (
					<button
						type="button"
						className={`${photoClass} ${styles.zoom}`}
						onClick={onOpenViewer}
						aria-label={t("profile:galleryDetail.verEnGrande", { name: item.name })}
					>
						{image}
						<span className={styles.zoomLabel} aria-hidden="true">
							{item.images.length > 1
								? t("profile:galleryDetail.verLasPaginas", { count: item.images.length })
								: t("profile:galleryDetail.ampliar")}
						</span>
					</button>
				) : (
					<div className={photoClass}>
						{item.unlocked ? image : <LockIcon size={52} />}
					</div>
				)}

				<h3 className={styles.title}>{item.name}</h3>
				<CardStamps item={item} />

				{item.unlocked ? (
					<>
						<p className={styles.text}>{item.text}</p>
						{item.lore && <p className={styles.lore}>{item.lore}</p>}
					</>
				) : (
					<div>
						<p className={styles.howTo}>{t("profile:galleryDetail.comoSeConsigue")}</p>
						<p className={styles.text}>{item.hint}</p>
					</div>
				)}

				{item.unlocked && isCard && (
					<p className={styles.meta}>
						{item.discoveredAt &&
							t("profile:galleryDetail.descubiertaEl", { discoveredAt: formatDiscovery(item.discoveredAt) })}
						{item.timesPlayed
							? t("profile:galleryDetail.jugada", { count: item.timesPlayed })
							: t("profile:galleryDetail.aunSinJugar")}
					</p>
				)}
				{item.unlocked && item.tab === "roles" && (
					<p className={styles.meta}>{t("profile:galleryDetail.agradecimientosAMiAmigoDanitron")}</p>
				)}
			</div>

			<div className={styles.nav}>
				<button type="button" onClick={() => onStep(-1)} disabled={total < 2}><RichText text="profile:galleryDetail.anterior" parts={[<span aria-hidden="true" />]} /></button>
				<span aria-live="polite"><RichText text="profile:galleryDetail.de" values={{ name: item.name, position, total }} parts={[<span className="sr-only" />]} /></span>
				<button type="button" onClick={() => onStep(1)} disabled={total < 2}><RichText text="profile:galleryDetail.siguiente" parts={[<span aria-hidden="true" />]} /></button>
			</div>
		</div>
	);
}

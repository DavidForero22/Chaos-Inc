// src/components/profile/information/gallery/GalleryDetail.tsx

import type { GalleryItem } from "../../../../types/gallery";
import { CardStamps } from "./CardStamps";
import GalleryImage from "./GalleryImage";
import LockIcon from "./LockIcon";
import styles from "./GalleryDetail.module.css";

interface GalleryDetailProps {
	item: GalleryItem;
	position: number;
	total: number;
	onStep: (delta: number) => void;
	onOpenViewer: () => void;
	/** Solo en móvil, donde la ficha ocupa toda la hoja */
	onBack?: () => void;
}

function formatDate(iso: string) {
	const date = new Date(iso);
	const sameYear = date.getFullYear() === new Date().getFullYear();
	return date.toLocaleDateString("es-ES", {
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
				<button type="button" className={styles.back} onClick={onBack}>
					<span aria-hidden="true">←</span> Volver al álbum
				</button>
			)}

			<div className={styles.scroll} key={`${item.tab}-${item.id}`}>
				{canZoom ? (
					<button
						type="button"
						className={`${photoClass} ${styles.zoom}`}
						onClick={onOpenViewer}
						aria-label={`Ver ${item.name} en grande`}
					>
						{image}
						<span className={styles.zoomLabel} aria-hidden="true">
							{item.images.length > 1
								? `Ver las ${item.images.length} páginas`
								: "Ampliar"}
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
						<p className={styles.howTo}>Cómo se consigue</p>
						<p className={styles.text}>{item.hint}</p>
					</div>
				)}

				{item.unlocked && isCard && (
					<p className={styles.meta}>
						{item.discoveredAt &&
							`Descubierta el ${formatDate(item.discoveredAt)} · `}
						{item.timesPlayed
							? `Jugada ${item.timesPlayed} ${item.timesPlayed === 1 ? "vez" : "veces"}`
							: "Aún sin jugar"}
					</p>
				)}
				{item.unlocked && item.tab === "roles" && (
					<p className={styles.meta}>Agradecimientos a mi amigo Danitron</p>
				)}
			</div>

			<div className={styles.nav}>
				<button type="button" onClick={() => onStep(-1)} disabled={total < 2}>
					<span aria-hidden="true">‹</span> Anterior
				</button>
				<span aria-live="polite">
					<span className="sr-only">{item.name}, </span>
					{position} de {total}
				</span>
				<button type="button" onClick={() => onStep(1)} disabled={total < 2}>
					Siguiente <span aria-hidden="true">›</span>
				</button>
			</div>
		</div>
	);
}

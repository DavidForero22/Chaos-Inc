// src/components/profile/information/gallery/GalleryViewerModal.tsx

import { useEffect, useRef, useState } from "react";
import AnimatedOverlay from "../../../../layouts/site-overlay/AnimatedOverlay.tsx";
import { useModalOverlay } from "../../../../hooks/ui/useModalOverlay.ts";
import { useDialogFocus } from "../../../../hooks/ui/useDialogFocus.ts";
import styles from "./GalleryViewerModal.module.css";
import { t } from "../../../../i18n/index.ts";

interface GalleryViewerModalProps {
	title: string;
	/** Varias imágenes forman un documento por páginas */
	images: string[];
	onClose: () => void;
}

export default function GalleryViewerModal({
	title,
	images,
	onClose,
}: GalleryViewerModalProps) {
	const [page, setPage] = useState(0);
	const viewerRef = useRef<HTMLDivElement>(null);
	const last = images.length - 1;

	const { isClosing, closeAnimated, handleBackdropClick } =
		useModalOverlay(onClose);
	useDialogFocus(viewerRef);

	const goTo = (delta: number) =>
		setPage((p) => Math.min(last, Math.max(0, p + delta)));

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			const delta = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
			if (delta) setPage((p) => Math.min(last, Math.max(0, p + delta)));
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [last]);

	return (
		<AnimatedOverlay
			isClosing={isClosing}
			onBackdropClick={handleBackdropClick}
			ariaLabelledby="viewer-title"
		>
			<div ref={viewerRef} tabIndex={-1} className={styles.viewerWrapper}>
				<h2 id="viewer-title" className={styles.viewerTitle}>
					{title}
				</h2>

				<button
					type="button"
					className={styles.closeBtn}
					onClick={closeAnimated}
					aria-label={t("profile:galleryViewerModal.cerrarVisor")}
				>
					✕
				</button>

				<div className={styles.imageArea}>
					<img
						src={images[page]}
						alt={last > 0 ? t("profile:galleryViewerModal.paginaDe", { title, page: page + 1, last: last + 1 }) : title}
						className={styles.viewerImage}
					/>
					{last > 0 && (
						<div className={styles.pageControls}>
							<button
								type="button"
								onClick={() => goTo(-1)}
								aria-disabled={page === 0}
								aria-label={t("profile:galleryViewerModal.paginaAnterior")}
								className={styles.pageBtn}
							>
								←
							</button>
							<span className={styles.pageCounter} aria-live="polite">
								{page + 1} / {last + 1}
							</span>
							<button
								type="button"
								onClick={() => goTo(1)}
								aria-disabled={page === last}
								aria-label={t("profile:galleryViewerModal.paginaSiguiente")}
								className={styles.pageBtn}
							>
								→
							</button>
						</div>
					)}
				</div>
			</div>
		</AnimatedOverlay>
	);
}

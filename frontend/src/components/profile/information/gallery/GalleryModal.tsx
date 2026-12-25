// src/components/profile/information/gallery/GalleryModal.tsx

import { useEffect, useRef, useState } from "react";

import GalleryGrid from "./GalleryGrid";
import GalleryDetail from "./GalleryDetail";
import GalleryViewerModal from "./GalleryViewerModal.tsx";
import { SkeletonGrid, SkeletonRegion } from "../../../ui/Skeleton/Skeleton";
import AnimatedOverlay from "../../../../layouts/site-overlay/AnimatedOverlay.tsx";
import { useModalOverlay } from "../../../../hooks/ui/useModalOverlay.ts";
import { useDialogFocus } from "../../../../hooks/ui/useDialogFocus.ts";
import { useGalleryData } from "../../../../hooks/profile/useGalleryData.ts";
import { useSeenCards } from "../../../../hooks/profile/useSeenCards.ts";
import { useAuthStore } from "../../../../store/auth/useAuthStore.ts";
import type { GalleryItem, GalleryTab } from "../../../../types/gallery.ts";
import styles from "./GalleryModal.module.css";
import { t } from "../../../../i18n/index.ts";

const TABS: { id: GalleryTab; label: string }[] = [
	{ id: "cards", get label() { return t("profile:galleryModal.cards_label"); } },
	{ id: "roles", get label() { return t("profile:galleryModal.roles_label"); } },
	{ id: "endings", get label() { return t("profile:galleryModal.endings_label"); } },
	{ id: "extras", get label() { return t("profile:galleryModal.extras_label"); } },
];

const FILTERS = [
	{ id: "all", get label() { return t("profile:galleryModal.todas"); } },
	{ id: "attack", get label() { return t("profile:useGalleryData.attack"); } },
	{ id: "heal", get label() { return t("profile:useGalleryData.heal"); } },
	{ id: "perk", get label() { return t("profile:useGalleryData.perk"); } },
	{ id: "default", get label() { return t("profile:useGalleryData.default"); } },
	{ id: "chaotic", get label() { return t("profile:galleryModal.caotica"); } },
];

const MOBILE = "(max-width: 767px)";

function matches(item: GalleryItem, filter: string) {
	if (filter === "all") return true;
	return filter === "chaotic" ? item.chaotic : item.type === filter;
}

interface GalleryModalProps {
	onClose: () => void;
}

export default function GalleryModal({ onClose }: GalleryModalProps) {
	const { album, loading, error } = useGalleryData();
	const { isNew, markSeen } = useSeenCards(useAuthStore((s) => s.id));

	const [tab, setTab] = useState<GalleryTab>("cards");
	const [filter, setFilter] = useState("all");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [viewerOpen, setViewerOpen] = useState(false);
	const [detailOpen, setDetailOpen] = useState(false); // Solo cuenta en móvil
	const [isMobile, setIsMobile] = useState(() => matchMedia(MOBILE).matches);

	const bookRef = useRef<HTMLDivElement>(null);
	const gridRef = useRef<HTMLDivElement>(null);

	// Con el visor abierto, Escape y Tab son cosa suya
	const { isClosing, closeAnimated, handleBackdropClick } = useModalOverlay(
		onClose,
		viewerOpen,
	);
	useDialogFocus(bookRef, !viewerOpen);

	useEffect(() => {
		const query = matchMedia(MOBILE);
		const update = () => setIsMobile(query.matches);
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);

	const section = album?.[tab] ?? [];
	const items =
		tab === "cards" ? section.filter((i) => matches(i, filter)) : section;
	// Siempre hay uno elegido: así la hoja derecha nunca está vacía
	const index = Math.max(
		0,
		items.findIndex((i) => i.id === selectedId),
	);
	const selected: GalleryItem | undefined = items[index];

	const select = (item: GalleryItem) => {
		setSelectedId(item.id);
		markSeen(item);
	};

	const step = (delta: number) => {
		if (items.length < 2) return;
		const next = items[(index + delta + items.length) % items.length];
		select(next);
		const button = gridRef.current?.querySelector<HTMLElement>(
			`[data-item="${next.id}"]`,
		);
		// Si se estaba moviendo por la rejilla, el foco acompaña
		if (gridRef.current?.contains(document.activeElement)) button?.focus();
		else button?.scrollIntoView({ block: "nearest" });
	};

	const openTab = (next: GalleryTab) => {
		setTab(next);
		setFilter("all");
		setSelectedId(null);
		setDetailOpen(false);
	};

	const pickFilter = (next: string) => {
		setFilter(next);
		setSelectedId(null);
	};

	const backToGrid = () => {
		setDetailOpen(false);
		// Volver al cromo que se estaba mirando
		requestAnimationFrame(() =>
			gridRef.current
				?.querySelector<HTMLElement>(`[data-item="${selected?.id}"]`)
				?.focus(),
		);
	};

	const handleTabKeys = (e: React.KeyboardEvent) => {
		const at = TABS.findIndex((t) => t.id === tab);
		const to = {
			ArrowRight: (at + 1) % TABS.length,
			ArrowLeft: (at + TABS.length - 1) % TABS.length,
			Home: 0,
			End: TABS.length - 1,
		}[e.key];
		if (to === undefined) return;
		e.preventDefault();
		openTab(TABS[to].id);
		document.getElementById(`gallery-tab-${TABS[to].id}`)?.focus();
	};

	const handlePageKeys = (e: React.KeyboardEvent) => {
		if (e.target instanceof HTMLSelectElement) return;
		if (isMobile && !detailOpen) return;
		if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
		e.preventDefault();
		step(e.key === "ArrowRight" ? 1 : -1);
	};

	const filters =
		tab !== "cards" ? null : isMobile ? (
			<label className={styles.selectFilter}>{t("profile:galleryModal.ver")}<select value={filter} onChange={(e) => pickFilter(e.target.value)}>
					{FILTERS.map((f) => (
						<option key={f.id} value={f.id}>{f.label}</option>
					))}
				</select>
			</label>
		) : (
			<div className={styles.filters} role="group" aria-label={t("profile:galleryModal.filtrarCartas")}>
				{FILTERS.map((f) => (
					<button
						key={f.id}
						type="button"
						aria-pressed={f.id === filter}
						className={f.id === filter ? styles.filterOn : ""}
						onClick={() => pickFilter(f.id)}
					>
						{f.label}
					</button>
				))}
			</div>
		);

	const grid = (
		<section className={`${styles.page} ${styles.leftPage}`}>
			{filters}
			<GalleryGrid
				// Al cambiar de sección o filtro, la lista empieza arriba
				key={`${tab}-${filter}`}
				gridRef={gridRef}
				items={items}
				numberOf={(item) => section.indexOf(item) + 1}
				selectedId={selected?.id ?? null}
				isNew={isNew}
				onSelect={(item) => {
					select(item);
					setDetailOpen(true);
				}}
			/>
		</section>
	);

	const detail = selected && (
		<section className={`${styles.page} ${styles.rightPage}`}>
			<GalleryDetail
				item={selected}
				position={index + 1}
				total={items.length}
				onStep={step}
				onOpenViewer={() => setViewerOpen(true)}
				onBack={isMobile ? backToGrid : undefined}
			/>
		</section>
	);

	return (
		<>
			<AnimatedOverlay
				isClosing={isClosing}
				onBackdropClick={handleBackdropClick}
				ariaLabelledby="gallery-title"
			>
				<div ref={bookRef} tabIndex={-1} className={styles.book}>
					<header className={styles.cover}>
						<h2 id="gallery-title" className={styles.title}>{t("profile:galleryModal.galeria")}</h2>
						<div
							className={styles.tabs}
							role="tablist"
							aria-label={t("profile:galleryModal.secciones")}
							onKeyDown={handleTabKeys}
						>
							{TABS.map(({ id, label }) => {
								const total = album?.[id].length ?? 0;
								const done = album?.[id].filter((i) => i.unlocked).length ?? 0;
								return (
									<button
										key={id}
										id={`gallery-tab-${id}`}
										type="button"
										role="tab"
										aria-selected={tab === id}
										aria-controls="gallery-pages"
										tabIndex={tab === id ? 0 : -1}
										disabled={!album}
										className={`${styles.tab} ${tab === id ? styles.tabOn : ""}`}
										onClick={() => openTab(id)}
									>
										<span>{label}</span>
										<span className={styles.count}>
											{album ? `${done}/${total}` : "–"}
										</span>
										<span className={styles.bar} aria-hidden="true">
											<span
												style={{ width: `${total ? (100 * done) / total : 0}%` }}
											/>
										</span>
									</button>
								);
							})}
						</div>
						<button
							type="button"
							onClick={closeAnimated}
							className={styles.close}
							aria-label={t("profile:galleryModal.cerrarLaGaleria")}
						>
							✕
						</button>
					</header>

					<div
						id="gallery-pages"
						className={styles.pages}
						role="tabpanel"
						aria-labelledby={`gallery-tab-${tab}`}
						onKeyDown={handlePageKeys}
					>
						{loading && (
							<div className={`${styles.page} ${styles.fullPage}`}>
								<SkeletonRegion label={t("profile:galleryModal.desempolvandoAlbum")}>
									<div className={styles.skeletonPages}>
										<SkeletonGrid count={9} size={110} />
										<SkeletonGrid count={9} size={110} />
									</div>
								</SkeletonRegion>
							</div>
						)}

						{error && (
							<div
								className={`${styles.page} ${styles.fullPage} ${styles.error}`}
								role="alert"
							>
								<p>{error}</p>
								<button
									type="button"
									onClick={closeAnimated}
									className="ar-btn ar-btn--sm"
								>{t("profile:galleryModal.cerrarAlbum")}</button>
							</div>
						)}

						{album &&
							(isMobile ? (
								detailOpen ? (
									detail
								) : (
									grid
								)
							) : (
								<>
									{grid}
									{detail}
								</>
							))}
					</div>
				</div>
			</AnimatedOverlay>

			{viewerOpen && selected && (
				<GalleryViewerModal
					title={selected.name}
					images={selected.images}
					onClose={() => setViewerOpen(false)}
				/>
			)}
		</>
	);
}

// src/layouts/NotebookLayout.tsx
// Accesibilidad comprobada: SI

import { useState, useEffect, Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/ui/Navbar/Navbar";
import AnnouncementBanner from "../components/ui/Announcement/AnnouncementBanner";
import { focusContent } from "../utils/focusContent";
import { pageName } from "../utils/pageTitle";
import styles from "./NotebookLayout.module.css";
import Footer from "../components/Footer";
import PageTransition from "../components/ui/PageTransition";
import { FaArrowUp } from "react-icons/fa";
import { SkeletonPage } from "../components/ui/Skeleton/Skeleton";
import { ProfileSkeleton } from "../components/profile/ProfileSkeleton";
import { RoomsPageSkeleton } from "../components/rooms/RoomsSkeleton";
import { useFestivity } from "../hooks/ui/useFestivity";
import { t } from "../i18n";

/** El mismo esqueleto que usa la página al pedir sus datos, para que no se vean dos seguidos */
function PageSkeleton() {
	const { pathname } = useLocation();
	if (pathname.startsWith("/profile")) return <ProfileSkeleton />;
	if (pathname === "/rooms") return <RoomsPageSkeleton />;
	return <SkeletonPage />;
}

/** Avisa a la animación de inicio de que la primera página ya está pintada */
function PageReady() {
	useEffect(() => {
		document.documentElement.dataset.pagina = "lista";
		window.dispatchEvent(new Event("pagina-lista"));
	}, []);
	return null;
}

export default function NotebookLayout() {
	const { pathname } = useLocation();
	const [showScrollTop, setShowScrollTop] = useState(false);
	// Adornos de temporada: null los días normales
	const festive = useFestivity();

	// Efecto para detectar el scroll del usuario
	useEffect(() => {
		const handleScroll = () => {
			if (window.scrollY > 300) {
				setShowScrollTop(true);
			} else {
				setShowScrollTop(false);
			}
		};

		window.addEventListener("scroll", handleScroll);

		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	// Función para volver arriba con animación suave
	const scrollToTop = () => {
		window.scrollTo({
			top: 0,
			behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
		});
	};

	return (
		<div className={styles.pageWrapper} style={festive?.decorations.underline(festive.festivity)} data-archivo>
			<a
				href="#contenido"
				className={styles.skipLink}
				onClick={(e) => {
					e.preventDefault();
					focusContent();
				}}
			>{t("common:notebookLayout.saltarAlContenido")}</a>

			{festive && <festive.decorations.DeskLight festivity={festive.festivity} />}

			<div className={styles.folderStage}>
				{festive && <festive.decorations.BehindFolder festivity={festive.festivity} />}
				<div className={styles.notebookContainer}>
					{/* ── Pestañas + auth (gestionado en Navbar) ── */}
					<Navbar />
					{festive && <festive.decorations.Garland festivity={festive.festivity} />}

					{/* ── Hoja de papel dentro de la carpeta ── */}
					<main id="contenido" tabIndex={-1} aria-label={pageName(pathname)} className={styles.notebookPaper}>
						{[130, 300].map((top) => (
							<span key={top} className={styles.punch} style={{ top }} aria-hidden="true">
								{festive && <festive.decorations.HoleRing festivity={festive.festivity} />}
							</span>
						))}
						{/* Contenido principal */}
						{/* Aviso de la administración o mantenimiento */}
						<AnnouncementBanner />
						{/* Mientras se descarga la página, esqueleto dentro de la hoja */}
						<PageTransition path={pathname}>
							<Suspense fallback={<PageSkeleton />}>
								<Outlet />
								<PageReady />
							</Suspense>
						</PageTransition>
					</main>

					{/* ── Rótulo de la carpeta (decorativo) ── */}
					<span className={styles.folderLabel} aria-hidden="true">{t("common:notebookLayout.archivoGeneralNoSacarDeLa")}</span>
				</div>
			</div>

			<Footer />

			{/* ── Botón Flotante Volver Arriba ── */}
			<button
				onClick={scrollToTop}
				className={`${styles.scrollToTopBtn} ${
					showScrollTop ? styles.visible : styles.hidden
				} ${festive ? styles.shaped : ""}`}
				aria-label={t("common:notebookLayout.volverAlInicioDeLaPagina")}
				title={t("common:notebookLayout.volverArriba")}
			>
				{festive && <festive.decorations.ButtonShape festivity={festive.festivity} />}
				<FaArrowUp className={styles.arrow} aria-hidden="true" />
			</button>
		</div>
	);
}

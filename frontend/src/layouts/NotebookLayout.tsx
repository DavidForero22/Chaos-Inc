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
import { SkeletonPage, SkeletonProfile } from "../components/ui/Skeleton/Skeleton";
import { RoomsPageSkeleton } from "../components/rooms/RoomsSkeleton";

/** El mismo esqueleto que usa la página al pedir sus datos, para que no se vean dos seguidos */
function PageSkeleton() {
	const { pathname } = useLocation();
	if (pathname.startsWith("/profile")) return <SkeletonProfile />;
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
		<div className={styles.pageWrapper} data-archivo>
			<a
				href="#contenido"
				className={styles.skipLink}
				onClick={(e) => {
					e.preventDefault();
					focusContent();
				}}
			>
				Saltar al contenido
			</a>

			<div className={styles.notebookContainer}>
				{/* ── Pestañas + auth (gestionado en Navbar) ── */}
				<Navbar />

				{/* ── Hoja de papel dentro de la carpeta ── */}
				<main id="contenido" tabIndex={-1} aria-label={pageName(pathname)} className={styles.notebookPaper}>
					<span className={styles.punch} style={{ top: 130 }} aria-hidden="true" />
					<span className={styles.punch} style={{ top: 300 }} aria-hidden="true" />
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
				<span className={styles.folderLabel} aria-hidden="true">
					Archivo general · No sacar de la oficina
				</span>
			</div>

			<Footer />

			{/* ── Botón Flotante Volver Arriba ── */}
			<button
				onClick={scrollToTop}
				className={`${styles.scrollToTopBtn} ${
					showScrollTop ? styles.visible : styles.hidden
				}`}
				aria-label="Volver al inicio de la página"
				title="Volver arriba"
			>
				<FaArrowUp aria-hidden="true" />
			</button>
		</div>
	);
}

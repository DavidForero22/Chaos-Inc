// src/components/navbar/Navbar.tsx
// Accesibilidad comprobada: SI

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useAuthStore } from "../../../store/auth/useAuthStore.ts";
import { InboxTab } from "../../inbox/InboxTab";
import { SettingsButton } from "../SettingsButton";
import { NavLinks } from "./NavLinks";
import styles from "./Navbar.module.css";

import { FaBars } from "react-icons/fa";
import { t } from "../../../i18n/index.ts";

const loadLogin = () => import("../Modals/AuthModal/LoginModal.tsx");
const loadRegister = () => import("../Modals/AuthModal/RegisterModal.tsx");
const LoginModal = lazy(loadLogin);
const RegisterModal = lazy(loadRegister);

export default function Navbar() {
	const { id, user, isGuest, role } = useAuthStore();
	const [showLogin, setShowLogin] = useState(false);
	const [showRegister, setShowRegister] = useState(false);
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const [disableMenuTransition, setDisableMenuTransition] = useState(false);
	const menuWrapperRef = useRef<HTMLDivElement>(null);

	// Props comunes que necesitan los enlaces
	const navProps = {
		userId: id,
		user,
		isGuest,
		role,
		setShowLogin,
		setShowRegister,
	};

	// Las ventanas de entrar y registrarse se descargan con la página ya cargada, para que abran al instante
	useEffect(() => {
		if (user && !isGuest) return;
		const timer = window.setTimeout(() => {
			loadLogin().catch(() => {});
			loadRegister().catch(() => {});
		}, 4000);
		return () => window.clearTimeout(timer);
	}, [user, isGuest]);

	// Asignar un listener para cuando se cambie la resolucion de la pantalla
	useEffect(() => {
		const mediaQuery = window.matchMedia("(max-width: 1050px)");

		const handleBreakpointChange = (e: MediaQueryListEvent) => {
			// Si pasa a escritorio (>1050px), cerrar menú sin animación
			if (!e.matches) {
				setDisableMenuTransition(true);
				setIsMenuOpen(false);
			}
		};

		mediaQuery.addEventListener("change", handleBreakpointChange);

		return () => {
			mediaQuery.removeEventListener("change", handleBreakpointChange);
		};
	}, []);

	// Cerrar al instante el menu desplegable
	useEffect(() => {
		if (!disableMenuTransition) return;

		const id = requestAnimationFrame(() => {
			setDisableMenuTransition(false);
		});

		return () => cancelAnimationFrame(id);
	}, [disableMenuTransition]);

	// Cerrar menu desplegable si se hace click fuera
	useEffect(() => {
		if (!isMenuOpen) return;

		const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
			const target = event.target;
			if (!(target instanceof Node)) return;

			if (menuWrapperRef.current && !menuWrapperRef.current.contains(target)) {
				setIsMenuOpen(false);
			}
		};

		document.addEventListener("mousedown", handleOutsideClick);
		document.addEventListener("touchstart", handleOutsideClick);

		return () => {
			document.removeEventListener("mousedown", handleOutsideClick);
			document.removeEventListener("touchstart", handleOutsideClick);
		};
	}, [isMenuOpen]);

	// Cerrar menú con tecla Escape
	useEffect(() => {
		if (!isMenuOpen) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setIsMenuOpen(false);
				// Devolver foco al botón del menú
				const menuButton = document.querySelector(`.${styles.mobileMenuTab}`);
				if (menuButton instanceof HTMLElement) {
					menuButton.focus();
				}
			}
		};

		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [isMenuOpen]);

	return (
		<>
			<nav
				className={styles.bookmarksContainer}
				aria-label={t("common:navbar.navegacionPrincipal")}
			>
				{/* ── GRUPO DE ESCRITORIO  ── */}
				<div className={styles.desktopGroup}>
					<NavLinks {...navProps} isMobile={false} />
				</div>

				{/* ── GRUPO MÓVIL ── */}
				<div ref={menuWrapperRef}>
					<button
						className={`${styles.bookmark} ${styles.mobileMenuTab}`}
						onClick={() => setIsMenuOpen(!isMenuOpen)}
						aria-expanded={isMenuOpen}
						aria-controls="menu-movil"
					>
						<span className={styles.label}><FaBars data-intro-logo="menu" aria-hidden="true" />{" "}{t("common:navbar.menu")}</span>
					</button>

					{/* Desplegable Móvil */}
					<div
						className={`${styles.dropdownMenu} ${
							isMenuOpen ? styles.dropdownMenuOpen : ""
						} ${disableMenuTransition ? styles.dropdownMenuNoTransition : ""}`}
						id="menu-movil"
						aria-hidden={!isMenuOpen}
						inert={!isMenuOpen ? true : undefined}
					>
						<NavLinks
							{...navProps}
							isMobile={true}
							onItemClick={() => {
								setIsMenuOpen(false);
								// Volver el foco al botón del menú
								const menuButton = document.querySelector(
									`.${styles.mobileMenuTab}`,
								);
								if (menuButton instanceof HTMLElement) {
									menuButton.focus();
								}
							}}
						/>
					</div>
				</div>

				<InboxTab />
				<SettingsButton className={`${styles.bookmark} ${styles.settingsTab}`} />
			</nav>

			{/* ── Modales ── */}
			<Suspense fallback={null}>
				{showLogin && (
					<LoginModal
						onClose={() => setShowLogin(false)}
						onSwitchToRegister={() => {
							setShowLogin(false);
							setShowRegister(true);
						}}
					/>
				)}
				{showRegister && (
					<RegisterModal
						onClose={() => setShowRegister(false)}
						onSwitchToLogin={() => {
							setShowRegister(false);
							setShowLogin(true);
						}}
					/>
				)}
			</Suspense>
		</>
	);
}

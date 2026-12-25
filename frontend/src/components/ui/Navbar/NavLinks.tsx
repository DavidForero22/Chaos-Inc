// src/components/navbar/NavLinks.tsx
// Accesibilidad comprobada: SI

import { NavLink } from "react-router-dom";
import { FaQuestion, FaBook, FaFolder, FaTrophy } from "react-icons/fa";
import { IoGameController } from "react-icons/io5";
import { LogoMark } from "../Logo.tsx";
import styles from "./Navbar.module.css";
import { GoPersonFill } from "react-icons/go";
import { t } from "../../../i18n/index.ts";

interface NavLinksProps {
	isMobile?: boolean;
	userId: string | null;
	user: any | null;
	isGuest: boolean;
	role: string | null;
	setShowLogin: (show: boolean) => void;
	setShowRegister: (show: boolean) => void;
	onItemClick?: () => void; // Para cerrar el menú al hacer click en móvil
}

export function NavLinks({
	isMobile = false,
	userId,
	user,
	isGuest,
	role,
	setShowLogin,
	setShowRegister,
	onItemClick,
}: NavLinksProps) {
	// Función para asignar las clases dependiendo de la vista (Móvil vs Escritorio)
	const getLinkClass =
		(desktopTabStyle: string) =>
		({ isActive }: { isActive: boolean }) => {
			if (isMobile) {
				return `${styles.mobileItem} ${isActive ? styles.mobileItemActive : ""}`;
			}
			return `${styles.bookmark} ${desktopTabStyle} ${isActive ? styles.bookmarkActive : ""}`;
		};

	// Enlace directo al perfil propio: con "end", la pestaña no se marca en los perfiles ajenos.
	// Los invitados no tienen URL única y se quedan en /profile
	const profilePath = isGuest || !userId ? "/profile" : `/profile/${userId}`;

	return (
		<>
			<NavLink
				to="/"
				end
				className={getLinkClass(styles.tabHome)}
				onClick={onItemClick}
			>
				<span className={styles.label}><LogoMark className={styles.logo} data-intro-logo={isMobile ? undefined : "logo"} />{" "}{t("common:navLinks.inicio")}</span>
			</NavLink>

			<NavLink
				to="/rooms"
				className={getLinkClass(styles.tabRooms)}
				onClick={onItemClick}
			>
				<span className={styles.label}><IoGameController aria-hidden="true" />{" "}{t("common:navLinks.salas")}</span>
			</NavLink>

			<NavLink
				to="/leaderboard"
				className={getLinkClass(styles.tabLeaderboard)}
				onClick={onItemClick}
			>
				<span className={styles.label}><FaTrophy aria-hidden="true" />{" "}{t("common:navLinks.clasificacion")}</span>
			</NavLink>

			<NavLink
				to="/how-to-play"
				className={getLinkClass(styles.tabHowTo)}
				onClick={onItemClick}
			>
				<span className={styles.label}><FaBook aria-hidden="true" />{" "}{t("common:navLinks.comoJugar")}</span>
			</NavLink>

			<NavLink
				to="/know-more"
				className={getLinkClass(styles.tabKnow)}
				onClick={onItemClick}
			>
				<span className={styles.label}><FaQuestion aria-hidden="true" />{" "}{t("common:navLinks.saberMas")}</span>
			</NavLink>

			{/* ── Zona de Perfil o Autenticación ── */}
			{user ? (
				<div
					className={isMobile ? styles.mobileUserGroup : styles.userGroup}
					role="group"
					aria-label={t("common:navLinks.accionesDeUsuario")}
				>
					{role === "admin" && !isGuest && (
						<NavLink
							to="/admin"
							className={getLinkClass(styles.tabAdmin)}
							onClick={onItemClick}
						>
							<span className={styles.label}><FaFolder aria-hidden="true" />{" "}{t("common:navLinks.admin")}</span>
						</NavLink>
					)}
					<NavLink
						to={profilePath}
						end
						className={getLinkClass(styles.tabProfile)}
						onClick={onItemClick}
					>
						<span className={styles.label}><GoPersonFill aria-hidden="true" /> {isGuest ? t("common:navLinks.invitado") : t("common:navLinks.perfil")}</span>
					</NavLink>
				</div>
			) : (
				<div
					className={isMobile ? styles.mobileUserGroup : styles.authGroup}
					role="group"
					aria-label={t("common:navLinks.opcionesDeAutenticacion")}
				>
					<button
						onClick={() => {
							setShowRegister(true);
							onItemClick?.();
						}}
						className={
							isMobile
								? styles.mobileItem
								: `${styles.bookmark} ${styles.tabRegister}`
						}
					>
						<span className={styles.label}>{t("common:navLinks.registrarse")}</span>
					</button>
					<button
						onClick={() => {
							setShowLogin(true);
							onItemClick?.();
						}}
						className={
							isMobile
								? styles.mobileItem
								: `${styles.bookmark} ${styles.tabLogin}`
						}
					>
						<span className={styles.label}>{t("common:navLinks.iniciarSesion")}</span>
					</button>
				</div>
			)}
		</>
	);
}

// src/components/profile/GameHistoryPagination.tsx
import styles from "./GameHistoryPagination.module.css";
import { t } from "../../../i18n";

interface GameHistoryPaginationProps {
	currentPage: number;
	totalPages: number;
	showingStart: number;
	showingEnd: number;
	totalItems: number;
	onPageChange: (page: number) => void;
}

export function GameHistoryPagination({
	currentPage,
	totalPages,
	showingStart,
	showingEnd,
	totalItems,
	onPageChange,
}: GameHistoryPaginationProps) {
	return (
		<nav
			className={styles.pagination}
			role="navigation"
			aria-label={t("profile:gameHistoryPagination.paginacionDelHistorialDePartidas")}
		>
			<button
				className={styles.pageBtn}
				onClick={() => onPageChange(currentPage - 1)}
				disabled={currentPage === 1}
				aria-label={t("profile:gameHistoryPagination.paginaAnterior")}
			>{t("profile:gameHistoryPagination.anterior")}</button>

			<span className={styles.pageInfo} aria-live="polite" aria-atomic="true">{t("profile:gameHistoryPagination.paginaDeMostrandoDeRegistros", { currentPage, totalPages, showingStart, showingEnd, totalItems })}</span>

			<button
				className={styles.pageBtn}
				onClick={() => onPageChange(currentPage + 1)}
				disabled={currentPage === totalPages}
				aria-label={t("profile:gameHistoryPagination.paginaSiguiente")}
			>{t("profile:gameHistoryPagination.siguiente")}</button>
		</nav>
	);
}

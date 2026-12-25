// src/components/ui/LoadError.tsx
// Algo no se ha podido cargar: se dice y se deja reintentar, en lugar de enseñar la página vacía.

import styles from "./LoadError.module.css";
import { t } from "../../i18n";

export default function LoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
	return (
		<div className={styles.box} role="alert">
			<h2>{title}</h2>
			<p>{t("common:loadError.revisaTuConexionYVuelveA")}</p>
			<button type="button" className="ar-btn" onClick={onRetry}>{t("common:loadError.reintentar")}</button>
		</div>
	);
}

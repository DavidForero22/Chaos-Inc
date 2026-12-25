// src/components/ui/Toast.tsx
// Accesibilidad comprobada: SI

import {
	FaInfoCircle,
	FaCheckCircle,
	FaExclamationTriangle,
	FaTimesCircle,
	FaTimes,
} from "react-icons/fa";
import { createPortal } from "react-dom";
import { useToastStore } from "../../../store/ui/useToastStore";
import styles from "./Toast.module.css";
import { t } from "../../../i18n";

export function Toast() {
	const { isVisible, message, type, hideToast } = useToastStore();

	if (typeof document === "undefined") return null;

	// Íconos con accesibilidad básica
	const icons = {
		info: <FaInfoCircle aria-hidden="true" />,
		success: <FaCheckCircle aria-hidden="true" />,
		warn: <FaExclamationTriangle aria-hidden="true" />,
		danger: <FaTimesCircle aria-hidden="true" />,
	};

	// Colores de fondo (sin cambios funcionales)
	const bgColors = {
		info: "bg-superficie border-tinta-2 text-tinta",
		success: "bg-exito border-beca text-beca",
		warn: "bg-copia border-jefe text-jefe",
		danger: "bg-aviso border-sello text-sello",
	};

	// Roles y etiquetas según el tipo de notificación
	const getAriaLabel = () => {
		switch (type) {
			case "danger":
				return t("common:toast.error");
			case "warn":
				return t("common:toast.advertencia");
			case "success":
				return t("common:toast.exito");
			default:
				return t("common:toast.informacion");
		}
	};

	const isAlert = type === "danger" || type === "warn";
	const ariaRole = isAlert ? "alert" : "status";
	const ariaLive = isAlert ? "assertive" : "polite";

	return createPortal(
		<div
			className={`${styles.toastContainer} ${isVisible ? styles.show : styles.hide}`}
			aria-hidden={!isVisible}
			aria-live="off" // El contenedor no anuncia, solo el contenido interno
		>
			<div
				className={`flex items-start gap-3 px-4 py-3 rounded shadow-xl border-l-4 min-w-70 max-w-sm ${bgColors[type]}`}
				role={ariaRole}
				aria-live={ariaLive}
				aria-atomic="true"
				aria-label={`${getAriaLabel()}${message}`}
			>
				{/* Ícono decorativo */}
				<div className="text-xl mt-0.5" aria-hidden="true">
					{icons[type]}
				</div>

				{/* Mensaje principal */}
				<span className="flex-1 font-medium text-sm leading-tight">
					{message}
				</span>

				{/* Botón de cerrar */}
				<button
					onClick={hideToast}
					className="opacity-75 hover:opacity-100 transition-opacity p-1 rounded"
					title={t("common:toast.cerrarNotificacion")}
					tabIndex={isVisible ? 0 : -1}
					disabled={!isVisible}
					aria-label={t("common:toast.cerrarNotificacion")}
				>
					<FaTimes aria-hidden="true" />
				</button>
			</div>
		</div>,
		document.body,
	);
}

// src/components/ui/Modals/ModalLayout.tsx
// Ventana emergente del archivo: carpeta de cartón con pestaña y un folio dentro.

import { useId, type ReactNode } from "react";
import { FaTimes } from "react-icons/fa";
import AnimatedOverlay from "../../../layouts/site-overlay/AnimatedOverlay.tsx";
import { useModalOverlay } from "../../../hooks/ui/useModalOverlay.ts";
import styles from "./ModalLayout.module.css";
import { t } from "../../../i18n/index.ts";

interface ModalLayoutProps {
	title: string;
	subtitle: string;
	onClose: () => void;
	onSubmit?: (e: React.FormEvent) => void;
	isLoading?: boolean;
	submitText?: string;
	cancelText?: string;
	loadingText?: string;
	switchButton?: ReactNode;
	children: ReactNode;
	disableBackdropClick?: boolean;
	hideSubmit?: boolean;
	closeOnly?: boolean;
	/** Texto de la pestaña de la carpeta (por defecto, «Chaos Resources») */
	tab?: string;
	/** Acción delicada: cinta de precaución y botón rojo. Con texto, sustituye al de la cinta */
	danger?: boolean | string;
}

/** Cabecera común: pestaña, botón de cerrar, cinta de peligro, título y subtítulo */
export function ModalShellHeader({
	id,
	title,
	subtitle,
	danger,
	onClose,
}: {
	/** Único por ventana: puede haber dos abiertas a la vez */
	id: string;
	title: string;
	subtitle: string;
	danger?: boolean | string;
	onClose: () => void;
}) {
	return (
		<>
			<button type="button" className={styles.closeBtn} onClick={onClose} aria-label={t("common:modalLayout.cerrar")}>
				<FaTimes aria-hidden="true" />
			</button>
			{danger && (
				<div className={styles.dangerBand} aria-hidden="true">
					{typeof danger === "string" ? danger : t("common:modalLayout.precaucionNoSePuedeDeshacer")}
				</div>
			)}
			<header className={styles.header}>
				<h2 id={`${id}-title`} className={styles.headerTitle}>
					{title}
				</h2>
				{subtitle && (
					<p id={`${id}-description`} className={styles.headerSub}>
						{subtitle}
					</p>
				)}
			</header>
		</>
	);
}

export default function ModalLayout({
	title,
	subtitle,
	onClose,
	onSubmit = (e) => e.preventDefault(),
	isLoading = false,
	submitText = t("common:modalLayout.aceptar"),
	cancelText = t("common:modalLayout.cancelar"),
	loadingText = t("common:modalLayout.procesando"),
	switchButton,
	children,
	disableBackdropClick = false,
	hideSubmit = false,
	closeOnly = false,
	tab = t("common:modalLayout.chaosResources"),
	danger = false,
}: ModalLayoutProps) {
	const id = useId();
	// Animación de cierre, Escape y clic fuera
	const { isClosing, closeAnimated, handleBackdropClick } = useModalOverlay(onClose, disableBackdropClick);

	const ContentWrapper = closeOnly ? "div" : "form";
	const wrapperProps = closeOnly ? {} : { onSubmit, "aria-label": title };

	return (
		<AnimatedOverlay
			isClosing={isClosing}
			onBackdropClick={handleBackdropClick}
			sheetOnMobile
			ariaLabelledby={`${id}-title`}
			ariaDescribedby={subtitle ? `${id}-description` : undefined}
		>
			<div className={`${styles.card} ${danger ? styles.danger : ""}`}>
				<div className={styles.tab} aria-hidden="true">
					{tab}
				</div>
				<div className={styles.sheet}>
					<ModalShellHeader id={id} title={title} subtitle={subtitle} danger={danger} onClose={closeAnimated} />

					<ContentWrapper className={styles.formWrapper} {...wrapperProps}>
						<div className={styles.body}>{children}</div>
						<div className={styles.footer}>
							{switchButton ? <div className={styles.switchWrap}>{switchButton}</div> : <div />}
							<div className={styles.actions}>
								{closeOnly ? (
									<button type="button" className={styles.btnPrimary} onClick={closeAnimated}>{t("common:modalLayout.cerrar")}</button>
								) : !hideSubmit ? (
									<>
										<button type="button" className={styles.btnSecondary} onClick={closeAnimated} disabled={isLoading}>
											{cancelText}
										</button>
										<button
											type="submit"
											className={`${styles.btnPrimary} ${danger ? styles.btnDanger : ""}`}
											disabled={isLoading}
										>
											{isLoading ? loadingText : submitText}
										</button>
									</>
								) : null}
							</div>
						</div>
					</ContentWrapper>
				</div>
			</div>
		</AnimatedOverlay>
	);
}

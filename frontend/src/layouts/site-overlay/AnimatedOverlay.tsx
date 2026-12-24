// src/components/ui/AnimatedOverlay.tsx

import { useRef, type ReactNode } from "react";
import { useDialogFocus } from "../../hooks/ui/useDialogFocus.ts";
import styles from "./AnimatedOverlay.module.css";

interface AnimatedOverlayProps {
	children: ReactNode;
	isClosing: boolean;
	onBackdropClick: (e: React.MouseEvent<HTMLDivElement>) => void;
	role?: string;
	ariaModal?: boolean;
	ariaLabelledby?: string;
	ariaDescribedby?: string;
	/** En móvil la ventana se pega abajo, a todo el ancho */
	sheetOnMobile?: boolean;
}

export default function AnimatedOverlay({
	children,
	isClosing,
	onBackdropClick,
	role = "dialog",
	ariaModal = true,
	ariaLabelledby,
	ariaDescribedby,
	sheetOnMobile = false,
}: AnimatedOverlayProps) {
	const boxRef = useRef<HTMLDivElement>(null);
	useDialogFocus(boxRef);

	return (
		<div
			ref={boxRef}
			tabIndex={-1}
			className={`${styles.overlay} ${sheetOnMobile ? styles.sheetOnMobile : ""} ${isClosing ? styles.fadeOut : styles.fadeIn}`}
			onClick={onBackdropClick}
			role={role}
			aria-modal={ariaModal}
			aria-labelledby={ariaLabelledby}
			aria-describedby={ariaDescribedby}
		>
			<div
				className={`${styles.contentContainer} ${isClosing ? styles.slideDown : styles.slideUp}`}
				onClick={(e) =>
					e.stopPropagation()
				} /* Evitar que el clic en el contenido cierre el modal */
			>
				{children}
			</div>
		</div>
	);
}

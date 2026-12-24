// src/components/ui/Modals/TabsModalLayout.tsx
// Igual que ModalLayout (carpeta con folio), con pestañas de separador dentro del folio.

import { useId, type ReactNode } from "react";
import AnimatedOverlay from "../../../layouts/site-overlay/AnimatedOverlay.tsx";
import { useModalOverlay } from "../../../hooks/ui/useModalOverlay.ts";
import { ModalShellHeader } from "./ModalLayout.tsx";
import base from "./ModalLayout.module.css";
import styles from "./TabsModalLayout.module.css";

export interface TabDefinition {
	id: string;
	label: string;
}

interface TabsModalLayoutProps {
	title: string;
	subtitle: string;
	tabs: TabDefinition[];
	activeTab: string;
	onTabChange: (tabId: string) => void;
	onClose: () => void;
	onSubmit: (e: React.FormEvent) => void;
	isLoading?: boolean;
	submitText?: string;
	loadingText?: string;
	children: ReactNode;
	disableBackdropClick?: boolean;
	/** Texto de la pestaña de la carpeta */
	tab?: string;
}

export default function TabsModalLayout({
	title,
	subtitle,
	tabs,
	activeTab,
	onTabChange,
	onClose,
	onSubmit,
	isLoading = false,
	submitText = "Guardar cambios",
	loadingText = "Procesando...",
	children,
	disableBackdropClick = false,
	tab = "Chaos Resources",
}: TabsModalLayoutProps) {
	const id = useId();
	const { isClosing, closeAnimated, handleBackdropClick } = useModalOverlay(onClose, disableBackdropClick);

	return (
		<AnimatedOverlay
			isClosing={isClosing}
			onBackdropClick={handleBackdropClick}
			sheetOnMobile
			ariaLabelledby={`${id}-title`}
			ariaDescribedby={subtitle ? `${id}-description` : undefined}
		>
			<div className={`${base.card} ${styles.wide}`}>
				<div className={base.tab} aria-hidden="true">
					{tab}
				</div>
				<div className={base.sheet}>
					<ModalShellHeader id={id} title={title} subtitle={subtitle} onClose={closeAnimated} />

					{/* ── Separadores ── */}
					<div className={styles.tabList} role="tablist">
						{tabs.map((t) => {
							const isActive = activeTab === t.id;
							return (
								<button
									key={t.id}
									type="button"
									role="tab"
									aria-selected={isActive}
									aria-controls={`panel-${t.id}`}
									id={`tab-${t.id}`}
									className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ""}`}
									onClick={() => onTabChange(t.id)}
								>
									{t.label}
								</button>
							);
						})}
					</div>

					<form className={base.formWrapper} onSubmit={onSubmit} aria-label={title}>
						<div className={base.body} role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
							{children}
						</div>

						<div className={base.footer}>
							<div className={base.actions}>
								<button type="button" className={base.btnSecondary} onClick={closeAnimated} disabled={isLoading}>
									Cancelar
								</button>
								<button type="submit" className={base.btnPrimary} disabled={isLoading}>
									{isLoading ? loadingText : submitText}
								</button>
							</div>
						</div>
					</form>
				</div>
			</div>
		</AnimatedOverlay>
	);
}

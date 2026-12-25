// src/components/game/board/IconGuide.tsx
// Chuleta de iconos: todos a la vista, separados por lo que dicen.
// Accesibilidad comprobada: SI

import { useCallback } from "react";
import { FaQuestion } from "react-icons/fa";
import { GUIDE_ITEMS, type GuideItem } from "../../../data/ui/iconGuide";
import { useGameUIStore } from "../../../store/game/useGameUIStore";
import { CloseButton, MatchDialog } from "../overlays/MatchDialog";
import styles from "./IconGuide.module.css";
import { t } from "../../../i18n";

const EFFECTS = GUIDE_ITEMS.filter((item) => item.group === "effect");
const TARGETS = GUIDE_ITEMS.filter((item) => item.group === "target");

function IconList({ title, items }: { title: string; items: GuideItem[] }) {
	return (
		<section>
			<h3>{title}</h3>
			<ul>
				{items.map((item) => (
					<li key={item.name}>
						<item.icon className={styles.icon} aria-hidden="true" />
						<span>
							<strong>{item.name}.</strong> {item.desc}
						</span>
					</li>
				))}
			</ul>
		</section>
	);
}

export function IconGuide() {
	const isOpen = useGameUIStore((state) => state.activeModal === "guide");
	const setActiveModal = useGameUIStore((state) => state.setActiveModal);
	const handleClose = useCallback(() => setActiveModal("none"), [setActiveModal]);

	return (
		<>
			<button
				type="button"
				onClick={() => setActiveModal(isOpen ? "none" : "guide")}
				className={styles.guideButton}
				title={t("game:iconGuide.guiaDeIconos")}
				aria-label={t("game:iconGuide.abrirGuiaDeIconos")}
				aria-haspopup="dialog"
				aria-expanded={isOpen}
			>
				<FaQuestion className="w-5 h-5" aria-hidden="true" />
			</button>

			{isOpen && (
				<MatchDialog
					onClose={handleClose}
					labelledBy="icon-guide-title"
					className={styles.sheet}
				>
					<div className={styles.head}>
						<h2 id="icon-guide-title">{t("game:iconGuide.queSignificaCadaIcono")}</h2>
						<CloseButton onClick={handleClose} />
					</div>
					<div className={styles.groups}>
						<IconList title={t("game:iconGuide.queHaceLaCarta")} items={EFFECTS} />
						<IconList title={t("game:iconGuide.aQuienAfecta")} items={TARGETS} />
					</div>
				</MatchDialog>
			)}
		</>
	);
}

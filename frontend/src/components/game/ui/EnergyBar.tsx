// src/components/game/ui/EnergyBar.tsx
// La energía que le queda a un trabajador, en una pila: cada punto de estrés le quita un tramo.

import styles from "./EnergyBar.module.css";
import { t } from "../../../i18n";

export function EnergyBar({ stress, max }: { stress: number; max: number }) {
	const energy = Math.max(0, max - stress);
	const tone = energy <= 1 ? styles.low : energy / max > 0.6 ? styles.high : styles.half;

	return (
		<>
			<span className={`${styles.battery} ${tone}`} aria-hidden="true">
				{Array.from({ length: max }, (_, i) => (
					<i key={i} className={i < energy ? "" : styles.spent} />
				))}
			</span>
			<b className={styles.count}>
				<span className="sr-only">{t("game:energyBar.energia")}{" "}</span>
				{energy}/{max}
			</b>
		</>
	);
}

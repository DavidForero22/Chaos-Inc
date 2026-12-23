// src/components/game/ui/StressTeeth.tsx
// El estrés, en dientes: uno negro por cada punto.

import styles from "./StressTeeth.module.css";

export function StressTeeth({ stress, max }: { stress: number; max: number }) {
	return (
		<span className={styles.teeth} aria-hidden="true">
			{Array.from({ length: max }, (_, i) => (
				<i key={i} className={i < stress ? styles.bad : ""} />
			))}
		</span>
	);
}

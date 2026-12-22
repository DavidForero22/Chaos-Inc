// src/components/profile/ProfileAchievements.tsx
// Accesibilidad comprobada: SI

import { useState } from "react";
import { ACHIEVEMENTS } from "../../../data/app/achievements.ts";
import type { UserAchievement } from "../../../types/user.ts";
import styles from "./ProfileAchievements.module.css";

interface ProfileAchievementsProps {
	userAchievements?: UserAchievement[];
}

type Filter = "all" | "unlocked" | "locked";

const FILTERS: { id: Filter; label: string }[] = [
	{ id: "all", label: "Todos" },
	{ id: "unlocked", label: "Conseguidos" },
	{ id: "locked", label: "Pendientes" },
];

// El marco sube de rango con el porcentaje de logros activos conseguidos
function getRank(percentage: number) {
	if (percentage === 0) return "none";
	if (percentage <= 25) return "bronze";
	if (percentage <= 50) return "silver";
	if (percentage <= 99) return "gold";
	return "platinum";
}

const formatUnlockDate = (date?: string) =>
	date
		? new Date(date).toLocaleDateString("es-ES", {
				day: "numeric",
				month: "long",
				year: "numeric",
			})
		: null;

export default function ProfileAchievements({
	userAchievements = [],
}: ProfileAchievementsProps) {
	const [filter, setFilter] = useState<Filter>("all");
	const [selectedId, setSelectedId] = useState<string | null>(null);

	const unlockedMap = new Map<string, string>();
	userAchievements.forEach((ach) =>
		unlockedMap.set(String(ach.id), ach.unlockedAt),
	);
	const isUnlocked = (id: string) => unlockedMap.has(String(id));

	// Solo los logros activos cuentan para el progreso
	const active = ACHIEVEMENTS.filter((a) => a.active);
	const upcoming = ACHIEVEMENTS.filter((a) => !a.active);
	const unlockedCount = active.filter((a) => isUnlocked(a.id)).length;
	const percentage =
		active.length > 0 ? Math.round((unlockedCount / active.length) * 100) : 0;
	const rank = getRank(percentage);

	const visible = active.filter((a) =>
		filter === "all"
			? true
			: filter === "unlocked"
				? isUnlocked(a.id)
				: !isUnlocked(a.id),
	);
	const selected = active.find((a) => a.id === selectedId) ?? null;

	return (
		<section
			className={styles.frame}
			data-rank={rank}
			aria-labelledby="achievements-heading"
		>
			<div className={styles.inner}>
				<div className={styles.head}>
					<h2 id="achievements-heading" className={styles.title}>
						Logros
					</h2>
					<div className={styles.filters} role="group" aria-label="Filtrar logros">
						{FILTERS.map((f) => (
							<button
								key={f.id}
								type="button"
								className={styles.chip}
								aria-pressed={filter === f.id}
								onClick={() => setFilter(f.id)}
							>
								{f.label}
							</button>
						))}
					</div>
				</div>

				<ul className={styles.grid} aria-label="Lista de logros">
					{visible.map((ach) => {
						const unlocked = isUnlocked(ach.id);
						return (
							<li key={ach.id}>
								<button
									type="button"
									className={`${styles.sticker} ${unlocked ? "" : styles.locked}`}
									style={{ backgroundImage: `url(${ach.image})` }}
									aria-pressed={selectedId === ach.id}
									aria-controls="achievement-detail"
									title={ach.title}
									onClick={() => setSelectedId(ach.id)}
								>
									<span className="sr-only">
										{ach.title}, {unlocked ? "conseguido" : "bloqueado"}
									</span>
								</button>
							</li>
						);
					})}
					{filter !== "unlocked" &&
						upcoming.map((ach) => (
							<li key={ach.id}>
								<span
									className={`${styles.sticker} ${styles.upcoming}`}
									title="Próximamente"
								>
									<span aria-hidden="true">?</span>
									<span className="sr-only">Logro por llegar</span>
								</span>
							</li>
						))}
				</ul>
				{visible.length === 0 && (
					<p className={styles.empty}>
						{filter === "unlocked"
							? "Todavía no hay logros conseguidos."
							: "¡Los tienes todos!"}
					</p>
				)}

				<div id="achievement-detail" className={styles.detail} aria-live="polite">
					{selected ? (
						<>
							<p className={styles.detailTitle}>
								{selected.title}
								<span className={styles.state}>
									{isUnlocked(selected.id)
										? `Conseguido el ${formatUnlockDate(unlockedMap.get(selected.id)) ?? "—"}`
										: "Bloqueado"}
								</span>
							</p>
							<p className={styles.detailText}>{selected.technicalDescription}</p>
							{isUnlocked(selected.id) && (
								<p className={styles.lore}>«{selected.lore}»</p>
							)}
						</>
					) : (
						<p className={styles.detailText}>
							Pulsa un logro para ver qué hay que hacer.
						</p>
					)}
				</div>

				<div className={styles.progress}>
					<div className={styles.progressText}>
						<span>Progreso</span>
						<strong>
							{unlockedCount} de {active.length} · {percentage} %
						</strong>
					</div>
					<div
						className={styles.bar}
						role="progressbar"
						aria-valuenow={percentage}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-label="Logros conseguidos"
					>
						<i style={{ width: `${percentage}%` }} />
					</div>
				</div>
			</div>
		</section>
	);
}

// src/components/profile/ProfileAchievements.tsx
// Accesibilidad comprobada: SI

import { useRef, useState } from "react";
import { useFlipGrid } from "../../../hooks/ui/useFlipGrid.ts";
import { ACHIEVEMENTS } from "../../../data/app/achievements.ts";
import type { UserAchievement } from "../../../types/user.ts";
import { getAchievementProgress } from "../../../utils/achievementProgress.ts";
import HonorFrame from "./honor/HonorFrame.tsx";
import { METALS } from "./honor/metals.ts";
import styles from "./ProfileAchievements.module.css";
import { t } from "../../../i18n/index.ts";
import { formatDate } from "../../../i18n/format.ts";

interface ProfileAchievementsProps {
	userAchievements?: UserAchievement[];
}

type Filter = "all" | "unlocked" | "locked";

const FILTERS: { id: Filter; label: string }[] = [
	{ id: "all", get label() { return t("profile:profileAchievements.all_label"); } },
	{ id: "unlocked", get label() { return t("profile:profileAchievements.unlocked_label"); } },
	{ id: "locked", get label() { return t("profile:profileAchievements.locked_label"); } },
];

const formatUnlockDate = (date?: string) =>
	date
		? formatDate(date, {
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

	const gridRef = useRef<HTMLUListElement>(null);
	const captureGrid = useFlipGrid(gridRef, filter);

	const unlockedMap = new Map<string, string>();
	userAchievements.forEach((ach) =>
		unlockedMap.set(String(ach.id), ach.unlockedAt),
	);
	const isUnlocked = (id: string) => unlockedMap.has(String(id));

	const active = ACHIEVEMENTS.filter((a) => a.active);
	const upcoming = ACHIEVEMENTS.filter((a) => !a.active);
	const { unlockedCount, percentage, rank } = getAchievementProgress(userAchievements);
	const metal = METALS[rank];

	const visible = active.filter((a) =>
		filter === "all"
			? true
			: filter === "unlocked"
				? isUnlocked(a.id)
				: !isUnlocked(a.id),
	);
	const selected = active.find((a) => a.id === selectedId) ?? null;

	return (
		<HonorFrame rank={rank} labelledBy="achievements-heading">
			<div className={styles.inner}>
				<div className={styles.head}>
					<h2 id="achievements-heading" className={styles.title}>{t("profile:profileAchievements.logros")}</h2>
					<div className={styles.filters} role="group" aria-label={t("profile:profileAchievements.filtrarLogros")}>
						{FILTERS.map((f) => (
							<button
								key={f.id}
								type="button"
								className={styles.chip}
								aria-pressed={filter === f.id}
								onClick={() => {
									if (f.id === filter) return;
									captureGrid();
									setFilter(f.id);
								}}
							>
								{f.label}
							</button>
						))}
					</div>
				</div>

				<ul ref={gridRef} className={styles.grid} aria-label={t("profile:profileAchievements.listaDeLogros")}>
					{visible.map((ach) => {
						const unlocked = isUnlocked(ach.id);
						return (
							<li key={ach.id} data-flip={ach.id}>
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
										{t(unlocked ? "profile:profileAchievements.conseguidoSr" : "profile:profileAchievements.bloqueadoSr", { title: ach.title })}
									</span>
								</button>
							</li>
						);
					})}
					{filter !== "unlocked" &&
						upcoming.map((ach) => (
							<li key={ach.id} data-flip={ach.id}>
								<span
									className={`${styles.sticker} ${styles.upcoming}`}
									title={t("profile:profileAchievements.proximamente")}
								>
									<span aria-hidden="true">?</span>
									<span className="sr-only">{t("profile:profileAchievements.logroPorLlegar")}</span>
								</span>
							</li>
						))}
				</ul>
				{visible.length === 0 && (
					<p className={styles.empty}>
						{filter === "unlocked"
							? t("profile:profileAchievements.todaviaNoHayLogrosConseguidos")
							: t("profile:profileAchievements.losTienesTodos")}
					</p>
				)}

				<div id="achievement-detail" className={styles.detail} aria-live="polite">
					{selected ? (
						<div key={selected.id} className={styles.detailBody}>
							<p className={styles.detailTitle}>
								{selected.title}
								<span className={styles.state}>
									{isUnlocked(selected.id)
										? t("profile:profileAchievements.conseguidoEl", { id: formatUnlockDate(unlockedMap.get(selected.id)) ?? "—" })
										: t("profile:profileAchievements.bloqueado")}
								</span>
							</p>
							<p className={styles.detailText}>{selected.technicalDescription}</p>
							<p className={styles.lore}>«{selected.lore}»</p>
						</div>
					) : (
						<p className={styles.detailText}>{t("profile:profileAchievements.pulsaUnLogroParaVerQue")}</p>
					)}
				</div>

				<div className={styles.progress}>
					<div className={styles.progressText}>
						<span>{t("profile:profileAchievements.progreso")}</span>
						<strong>{t("profile:profileAchievements.de", { unlockedCount, count: active.length, percentage })}</strong>
					</div>
					<div
						className={styles.bar}
						role="progressbar"
						aria-valuenow={percentage}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-label={t("profile:profileAchievements.logrosConseguidos")}
					>
						<i
							style={{
								width: `${percentage}%`,
								background: `linear-gradient(90deg, ${metal.dark}, ${metal.mid} 40%, ${metal.light})`,
							}}
						/>
					</div>
				</div>
			</div>
		</HonorFrame>
	);
}

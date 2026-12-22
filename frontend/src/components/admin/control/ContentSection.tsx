// src/components/admin/control/ContentSection.tsx
// Cartas (uso, victorias, descubrimiento) y logros (cuántos los tienen).

import { useMemo, useState } from "react";
import { useAdminResource } from "../../../hooks/admin/useAdminResource";
import type { AchievementStat, CardStat } from "../../../types/admin";
import { ACHIEVEMENTS } from "../../../data/app/achievements";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import { formatDate } from "./format";
import { Card, Empty, ErrorBox, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

type CardSort = "played" | "winRate" | "discovered" | "name";

const SORTS: { id: CardSort; label: string }[] = [
	{ id: "played", label: "Más jugadas" },
	{ id: "winRate", label: "Más ganadoras" },
	{ id: "discovered", label: "Más descubiertas" },
	{ id: "name", label: "Nombre" },
];

export default function ContentSection() {
	const { data, loading, error, reload } = useAdminResource<{ cards: CardStat[]; achievements: AchievementStat[] }>("/admin/content");
	const [sort, setSort] = useState<CardSort>("played");

	const cards = useMemo(() => {
		const list = [...(data?.cards ?? [])];
		list.sort((a, b) => {
			if (sort === "name") return a.name.localeCompare(b.name, "es");
			return ((b[sort] as number | null) ?? -1) - ((a[sort] as number | null) ?? -1);
		});
		return list;
	}, [data, sort]);

	const achievements = useMemo(() => {
		const stats = new Map((data?.achievements ?? []).map((a) => [a.id, a]));
		return ACHIEVEMENTS.filter((a) => a.active)
			.map((a) => ({ ...a, stat: stats.get(a.id) }))
			.sort((a, b) => (b.stat?.count ?? 0) - (a.stat?.count ?? 0));
	}, [data]);

	if (loading && !data) {
		return (
			<SkeletonRegion label="Cargando cartas y logros">
				<Skel w={260} h={36} />
				<Skel h={320} />
				<Skel h={260} />
			</SkeletonRegion>
		);
	}
	if (error && !data) return <ErrorBox message={error} onRetry={() => reload()} />;
	if (!data) return null;

	const maxPlayed = Math.max(1, ...cards.map((c) => c.played));
	const rarest = achievements.filter((a) => a.stat && a.stat.count > 0).slice(-1)[0];
	const nobody = achievements.filter((a) => !a.stat || a.stat.count === 0).length;

	return (
		<>
			<SectionHead title="Cartas y logros" kicker="Datos de todas las partidas · se recalcula cada 10 min" />

			<Card title="Cartas" note={`${cards.length} en el mazo`}>
				<div className={s.chips} role="group" aria-label="Ordenar cartas" style={{ marginBottom: 12 }}>
					{SORTS.map((o) => (
						<button key={o.id} type="button" className={s.chipBtn} aria-pressed={sort === o.id} onClick={() => setSort(o.id)}>
							{o.label}
						</button>
					))}
				</div>
				{cards.length === 0 ? (
					<Empty>No hay cartas en el catálogo.</Empty>
				) : (
					<div className={s.tableWrap}>
						<table className={s.table}>
							<thead>
								<tr>
									<th>Carta</th>
									<th>Veces jugada</th>
									<th className={s.hideSm}>En partidas</th>
									<th>Gana quien la usa</th>
									<th className={s.hideSm}>La han visto</th>
								</tr>
							</thead>
							<tbody>
								{cards.map((c) => (
									<tr key={c.id}>
										<td>
											<span className={s.who}>
												{c.image ? (
													<img src={`/cards/${c.image}`} alt="" width={30} height={42} style={{ objectFit: "cover", boxShadow: "0 1px 3px rgba(0,0,0,.3)" }} loading="lazy" />
												) : null}
												<span>
													{c.name}
													{c.category && c.category !== "normal" && (
														<span className={`${s.chip} ${s.info}`} style={{ marginLeft: 6 }}>
															{c.category}
														</span>
													)}
												</span>
											</span>
										</td>
										<td style={{ minWidth: 140 }}>
											<span className={s.inlineBar}>
												<span className={s.barTrack} aria-hidden="true">
													<span className={s.barFill} style={{ width: `${(c.played / maxPlayed) * 100}%`, background: "var(--ar-teal)" }} />
												</span>
												<span className={s.num}>{c.played}</span>
											</span>
										</td>
										<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
											{c.games}
										</td>
										<td className={s.num} style={{ textAlign: "left" }}>
											{c.winRate == null ? "—" : `${c.winRate} %`}
										</td>
										<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
											{c.discovered} jugadores
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</Card>

			<div style={{ marginTop: 12 }}>
				<Card
					title="Logros"
					note={rarest ? `el más raro: ${rarest.title} · ${nobody} sin conseguir` : `${nobody} sin conseguir todavía`}
				>
					<div className={s.tableWrap}>
						<table className={s.table}>
							<thead>
								<tr>
									<th>Logro</th>
									<th>Lo tienen</th>
									<th className={s.hideSm}>Último</th>
								</tr>
							</thead>
							<tbody>
								{achievements.map((a) => (
									<tr key={a.id}>
										<td>
											<span className={s.who}>
												<img src={a.image} alt="" width={36} height={36} style={{ objectFit: "cover", filter: a.stat?.count ? undefined : "grayscale(1)", opacity: a.stat?.count ? 1 : 0.6 }} loading="lazy" />
												<span>
													{a.title}
													<span className={s.muted} style={{ display: "block", fontWeight: 400, fontSize: ".8rem" }}>
														{a.technicalDescription}
													</span>
												</span>
											</span>
										</td>
										<td style={{ minWidth: 150 }}>
											<span className={s.inlineBar}>
												<span className={s.barTrack} aria-hidden="true">
													<span className={s.barFill} style={{ width: `${a.stat?.percent ?? 0}%`, background: "var(--ar-secre)" }} />
												</span>
												<span className={s.num}>
													{a.stat?.count ?? 0} · {a.stat?.percent ?? 0} %
												</span>
											</span>
										</td>
										<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
											{formatDate(a.stat?.lastAt)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</Card>
			</div>
		</>
	);
}

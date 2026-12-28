// src/components/admin/control/OverviewSection.tsx
// Portada: cifras clave, partidas por día, victorias por rol, pendientes y actividad.

import { useState } from "react";
import { FaSync } from "react-icons/fa";
import { useAdminResource } from "../../../hooks/admin/useAdminResource";
import type { ActivityItem, Overview, WinnerKey } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import { useControlRoom } from "./context";
import { WINNER_COLORS, WINNER_LABELS, actionLabel, formatDuration, formatWhen, timeAgo } from "./format";
import { Bars, Card, DayColumns, ErrorBox, Kpi, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";
import { ACHIEVEMENTS } from "../../../data/app/achievements";

const PROVIDERS: Record<string, string> = { email: "correo", google: "Google", discord: "Discord", guest: "invitado" };

function ActivityText({ item }: { item: ActivityItem }) {
	const { openDossier } = useControlRoom();
	const who = item.user ? (
		item.user.id ? (
			<button type="button" className={s.linkBtn} onClick={() => openDossier(item.user!.id!)}>
				{item.user.name}
			</button>
		) : (
			<b>{item.user.name}</b>
		)
	) : null;

	switch (item.type) {
		case "register":
			return <>{who} se ha dado de alta ({PROVIDERS[item.detail] ?? item.detail})</>;
		case "game":
			return (
				<>
					Partida #{item.gameId}:{" "}
					{item.detail === "canceled" ? "cancelada" : `gana ${WINNER_LABELS[item.detail as WinnerKey] ?? item.detail}`}
				</>
			);
		case "achievement":
			return (
				<>
					{who} desbloquea «{ACHIEVEMENTS.find((x) => x.id === item.detail)?.title ?? "un logro"}»
				</>
			);
		case "admin":
			return (
				<>
					<b>{item.user?.name}</b>: {actionLabel(item.detail).toLowerCase()}
					{item.target ? ` · ${item.target}` : ""}
				</>
			);
	}
}

export default function OverviewSection() {
	const [days, setDays] = useState<7 | 30>(7);
	const { data, loading, error, reload } = useAdminResource<Overview>(`/admin/overview?days=${days}`, { pollMs: 60000 });
	const { goTo } = useControlRoom();

	if (loading && !data) {
		return (
			<SkeletonRegion label="Cargando el resumen">
				<Skel w={260} h={36} />
				<div className={s.kpis}>
					{[0, 1, 2, 3].map((i) => (
						<Skel key={i} h={118} />
					))}
				</div>
				<div className={s.grid2}>
					<Skel h={240} />
					<Skel h={240} />
				</div>
			</SkeletonRegion>
		);
	}
	if (error && !data) return <ErrorBox message={error} onRetry={() => reload()} />;
	if (!data) return null;

	const { kpis } = data;
	const totalWins = Object.values(data.winRate).reduce((a, b) => a + b, 0);
	const pending = data.pending.reports + data.pending.moderation;

	return (
		<>
			<SectionHead title="Resumen" kicker={`Últimos ${days} días · se actualiza solo cada minuto`}>
				<div className={s.chips} role="group" aria-label="Periodo">
					{([7, 30] as const).map((d) => (
						<button key={d} type="button" className={s.chipBtn} aria-pressed={days === d} onClick={() => setDays(d)}>
							{d} días
						</button>
					))}
				</div>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => reload()}>
					<FaSync aria-hidden="true" /> Actualizar
				</button>
			</SectionHead>

			<div className={s.kpis}>
				<Kpi
					label="Altas nuevas"
					value={String(kpis.users.delta)}
					rawValue={kpis.users.delta}
					prev={kpis.users.prev}
					series={kpis.users.series}
					color="var(--ar-teal)"
				/>
				<Kpi
					label="Partidas jugadas"
					value={String(kpis.games.value)}
					rawValue={kpis.games.value}
					prev={kpis.games.prev}
					series={kpis.games.series}
					color="var(--ar-secre)"
				/>
				<Kpi
					label="Duración media"
					value={formatDuration(kpis.duration.value)}
					rawValue={kpis.duration.value}
					prev={kpis.duration.prev}
					series={kpis.duration.series}
					color="var(--ar-jefe)"
				/>
				<Kpi
					label="Jugando ahora"
					value={String(kpis.playingNow.value)}
					note={`${kpis.playingNow.inGame} en partida · ${kpis.playingNow.rooms} salas abiertas`}
					color="var(--ar-beca)"
				/>
			</div>

			<div className={s.grid2}>
				<Card title="Partidas por día" note={`${kpis.games.value} en ${days} días${kpis.games.withBots ? `, sin contar ${kpis.games.withBots} con bots` : ""}`}>
					<DayColumns data={data.gamesPerDay} label={`Partidas terminadas y canceladas en los últimos ${days} días`} />
				</Card>
				<Card title="Quién gana" note={totalWins ? `${totalWins} partidas` : undefined}>
					{totalWins === 0 ? (
						<p className={s.muted}>Aún no hay partidas en este periodo.</p>
					) : (
						<Bars
							max={totalWins}
							items={(Object.keys(WINNER_LABELS) as WinnerKey[]).map((k) => ({
								key: k,
								label: WINNER_LABELS[k],
								value: data.winRate[k] ?? 0,
								display: `${Math.round(((data.winRate[k] ?? 0) / totalWins) * 100)} %`,
								color: WINNER_COLORS[k],
							}))}
						/>
					)}
				</Card>
			</div>

			<div className={s.grid2}>
				<Card title="Actividad reciente">
					{data.activity.length === 0 ? (
						<p className={s.muted}>Sin actividad todavía.</p>
					) : (
						<ul className={s.feed}>
							{data.activity.map((a, i) => (
								<li key={`${a.type}-${a.at}-${i}`}>
									<time dateTime={a.at} title={timeAgo(a.at)}>
										{formatWhen(a.at)}
									</time>
									<span>
										<ActivityText item={a} />
									</span>
								</li>
							))}
						</ul>
					)}
				</Card>
				<Card title="Pendiente de revisar" note={pending ? `${pending} asuntos` : "al día"}>
					<div className={s.stack}>
						<p className={s.dialogText}>
							{pending === 0
								? "No hay nada pendiente. Buen trabajo."
								: "Hay asuntos esperando a que alguien de la administración los mire."}
						</p>
						<Bars
							items={[
								{ key: "r", label: "Denuncias", value: data.pending.reports, color: "var(--ar-sello)" },
								{ key: "m", label: "Nombres", value: data.pending.moderation, color: "var(--ar-jefe)" },
							]}
						/>
						<button type="button" className="ar-btn ar-btn--sm" onClick={() => goTo("moderation")}>
							Ir a moderación
						</button>
					</div>
				</Card>
			</div>
		</>
	);
}

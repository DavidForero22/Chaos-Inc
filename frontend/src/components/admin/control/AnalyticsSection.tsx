// src/components/admin/control/AnalyticsSection.tsx
// Analíticas: retención, duración, horas punta, jugadores por partida, cartas y altas.

import { useState } from "react";
import { FaSync } from "react-icons/fa";
import { useAdminResource } from "../../../hooks/admin/useAdminResource";
import type { AnalyticsData, WinnerKey } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import { WINNER_COLORS, WINNER_LABELS, formatDuration } from "./format";
import { Bars, Card, DayColumns, DayLines, ErrorBox, HeatGrid, Kpi, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

const RANGES = [
	{ v: 7, label: "7 días" },
	{ v: 30, label: "30 días" },
	{ v: 90, label: "90 días" },
	{ v: 0, label: "Todo" },
];

export default function AnalyticsSection() {
	const [days, setDays] = useState(30);
	const { data, loading, error, reload } = useAdminResource<AnalyticsData>(`/analytics?days=${days}`);

	const head = (
		<SectionHead title="Analíticas" kicker={days ? `Últimos ${days} días` : "Todo el historial"}>
			<div className={s.chips} role="group" aria-label="Periodo">
				{RANGES.map((r) => (
					<button key={r.v} type="button" className={s.chipBtn} aria-pressed={days === r.v} onClick={() => setDays(r.v)}>
						{r.label}
					</button>
				))}
			</div>
			<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => reload()}>
				<FaSync aria-hidden="true" /> Actualizar
			</button>
		</SectionHead>
	);

	if (loading && !data) {
		return (
			<>
				{head}
				<SkeletonRegion label="Cargando analíticas">
					<div className={s.kpis}>
						{[0, 1, 2, 3].map((i) => (
							<Skel key={i} h={96} />
						))}
					</div>
					<div className={s.grid2even}>
						<Skel h={230} />
						<Skel h={230} />
					</div>
				</SkeletonRegion>
			</>
		);
	}
	if (error && !data) {
		return (
			<>
				{head}
				<ErrorBox message={error} onRetry={() => reload()} />
			</>
		);
	}
	if (!data) return null;

	const r = data.retention;
	const winTotal = Object.values(data.win_rate).reduce((a, b) => a + b, 0);
	const social = data.social_auth;
	const socialTotal = social.email + social.google + social.discord;
	const ppgMax = Math.max(1, ...data.players_per_game.map((p) => p.games));
	const growthDates = data.user_growth.map((g) => g.date);

	return (
		<div style={{ opacity: loading ? 0.6 : 1, transition: "opacity .2s" }}>
			{head}

			<div className={s.kpis}>
				<Kpi label="Jugadores activos" value={String(r.activePlayers)} note="con al menos una partida" color="var(--ar-teal)" />
				<Kpi label="Repiten" value={`${r.returningRate} %`} note={`${r.returning} han jugado más de una`} color="var(--ar-beca)" />
				<Kpi label="Debutan" value={String(r.newPlayers)} note={`${r.veteranPlayers} ya jugaban antes`} color="var(--ar-secre)" />
				<Kpi
					label="Duración mediana"
					value={formatDuration(data.duration.median)}
					note={`media ${formatDuration(data.duration.average)} · ${data.duration.count} partidas`}
					color="var(--ar-jefe)"
				/>
			</div>

			<p className={s.muted} style={{ margin: "14px 0" }}>
				Las partidas con bots solo cuentan en «Jugadores activos», «Repiten» y «Debutan».
			</p>
			<div className={s.grid2even}>
				<Card title="Partidas por día">
					{data.games_per_day.length ? (
						<DayColumns data={data.games_per_day} label="Partidas terminadas y canceladas por día" />
					) : (
						<p className={s.muted}>Sin partidas en este periodo.</p>
					)}
				</Card>
				<Card title="Horas punta" note="hora de Madrid">
					<HeatGrid grid={data.peak_hours} />
				</Card>
			</div>

			<div className={s.grid3}>
				<Card title="Cuánto duran" note="minutos">
					<Bars items={data.duration.buckets.map((b) => ({ key: b.label, label: `${b.label} min`, value: b.count }))} />
				</Card>
				<Card title="Jugadores por partida">
					<Bars
						max={ppgMax}
						items={data.players_per_game.map((p) => ({ key: p.players, label: `${p.players} jugadores`, value: p.games, color: "var(--ar-secre)" }))}
					/>
				</Card>
				<Card title="Quién gana" note={winTotal ? `${winTotal} partidas` : undefined}>
					<Bars
						max={Math.max(1, winTotal)}
						items={(Object.keys(WINNER_LABELS) as WinnerKey[]).map((k) => ({
							key: k,
							label: WINNER_LABELS[k],
							value: data.win_rate[k] ?? 0,
							display: winTotal ? `${Math.round(((data.win_rate[k] ?? 0) / winTotal) * 100)} %` : "0 %",
							color: WINNER_COLORS[k],
						}))}
					/>
				</Card>
			</div>

			<div className={s.grid2}>
				<Card title="Altas por día">
					{growthDates.length ? (
						<DayLines
							dates={growthDates}
							label="Altas de cuentas e invitados por día"
							series={[
								{ name: "Cuentas", color: "var(--ar-teal)", values: data.user_growth.map((g) => g.registered) },
								{ name: "Invitados", color: "var(--ar-jefe)", values: data.user_growth.map((g) => g.guests) },
							]}
						/>
					) : (
						<p className={s.muted}>Sin altas en este periodo.</p>
					)}
				</Card>
				<Card title="Cómo entran" note={`${socialTotal} cuentas`}>
					<Bars
						max={Math.max(1, socialTotal)}
						items={[
							{ key: "email", label: "Correo", value: social.email, color: "var(--ar-tinta-2)" },
							{ key: "google", label: "Google", value: social.google, color: "#c0392b" },
							{ key: "discord", label: "Discord", value: social.discord, color: "#5865f2" },
						].map((i) => ({ ...i, display: `${i.value} · ${socialTotal ? Math.round((i.value / socialTotal) * 100) : 0} %` }))}
					/>
				</Card>
			</div>

			<div style={{ marginTop: 12 }}>
				<Card title="Cartas más jugadas" note="top 10 · el detalle está en Cartas y logros">
					{data.top_cards.length ? (
						<Bars items={data.top_cards.map((c) => ({ key: c.id, label: c.name, value: c.total }))} />
					) : (
						<p className={s.muted}>Todavía no se ha jugado ninguna carta.</p>
					)}
				</Card>
			</div>
		</div>
	);
}

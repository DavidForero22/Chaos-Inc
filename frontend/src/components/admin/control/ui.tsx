// src/components/admin/control/ui.tsx
// Piezas visuales compartidas de la Sala de control

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Character } from "../../character/Character";
import type { CharacterLook } from "../../character/pieces";
import { initials, trend } from "./format";
import s from "./ControlRoom.module.css";

// ── Cabecera de apartado ──
export function SectionHead({
	title,
	kicker,
	children,
}: {
	title: string;
	kicker?: string;
	children?: ReactNode;
}) {
	return (
		<header className={s.sectionHead}>
			<div>
				<h2 className={s.sectionTitle}>{title}</h2>
				{kicker && <div className={s.sectionKicker}>{kicker}</div>}
			</div>
			{children && <div className={s.actions}>{children}</div>}
		</header>
	);
}

export function Card({
	title,
	note,
	children,
	className = "",
}: {
	title?: string;
	note?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section className={`${s.card} ${className}`}>
			{title && (
				<h3 className={s.cardTitle}>
					{title}
					{note && <small>{note}</small>}
				</h3>
			)}
			{children}
		</section>
	);
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
	return (
		<div className={s.error} role="alert">
			{message}{" "}
			{onRetry && (
				<button type="button" className={s.linkBtn} onClick={onRetry}>
					Reintentar
				</button>
			)}
		</div>
	);
}

export function Empty({ children }: { children: ReactNode }) {
	return <p className={s.empty}>{children}</p>;
}

// ── Cara de un jugador; sin personaje (cuenta borrada), sus iniciales ──
export function Avatar({ name, look, size = 36 }: { name: string; look?: CharacterLook | null; size?: number }) {
	return (
		<span className={s.avatar} style={{ width: size, height: size }} aria-hidden="true">
			{look ? <Character look={look} /> : initials(name)}
		</span>
	);
}

// ── Minigráfica de línea ──
export function Sparkline({ values, color = "var(--ar-teal)", label }: { values: (number | null)[]; color?: string; label: string }) {
	const nums = values.map((v) => v ?? 0);
	const max = Math.max(1, ...nums);
	const min = Math.min(0, ...nums);
	const w = 120;
	const h = 34;
	const step = nums.length > 1 ? w / (nums.length - 1) : w;
	const pts = nums.map((v, i) => `${(i * step).toFixed(1)},${(h - 3 - ((v - min) / (max - min || 1)) * (h - 6)).toFixed(1)}`);

	return (
		<svg className={s.spark} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label}>
			<polyline points={`0,${h} ${pts.join(" ")} ${w},${h}`} fill={color} opacity="0.12" stroke="none" />
			<polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
		</svg>
	);
}

// ── Tarjeta de cifra clave ──
export function Kpi({
	label,
	value,
	prev,
	rawValue,
	series,
	color,
	note,
}: {
	label: string;
	value: string;
	/** Valores para calcular la variación (si no hay, se muestra `note`) */
	rawValue?: number | null;
	prev?: number | null;
	series?: (number | null)[];
	color?: string;
	note?: string;
}) {
	const t = rawValue !== undefined && prev !== undefined ? trend(rawValue, prev) : null;
	return (
		<div className={s.kpi} style={color ? ({ "--kpi": color } as React.CSSProperties) : undefined}>
			<div className={s.kpiLabel}>{label}</div>
			<div className={s.kpiValue}>{value}</div>
			<div className={`${s.kpiTrend} ${t?.dir === "up" ? s.up : t?.dir === "down" ? s.down : ""}`}>
				{t ? `${t.dir === "up" ? "▲ " : t.dir === "down" ? "▼ " : ""}${t.text}` : note}
			</div>
			{series && <Sparkline values={series} color={color} label={`Evolución de ${label.toLowerCase()}`} />}
		</div>
	);
}

// ── Barras horizontales ──
export interface BarItem {
	key: string | number;
	label: ReactNode;
	value: number;
	display?: string;
	color?: string;
}

export function Bars({ items, max }: { items: BarItem[]; max?: number }) {
	const top = max ?? Math.max(1, ...items.map((i) => i.value));
	return (
		<div className={s.bars}>
			{items.map((i) => (
				<div key={i.key} className={s.bar}>
					<span className={s.barLabel}>{i.label}</span>
					<span className={s.barTrack} aria-hidden="true">
						<span
							className={s.barFill}
							style={{ width: `${Math.min(100, (i.value / top) * 100)}%`, background: i.color ?? "var(--ar-teal)" }}
						/>
					</span>
					<span className={s.num}>{i.display ?? i.value}</span>
				</div>
			))}
		</div>
	);
}

// ── Ancho real del contenedor (para dibujar las gráficas sin escalar el texto) ──
function useWidth<T extends HTMLElement>(fallback = 600) {
	const ref = useRef<T>(null);
	const [w, setW] = useState(fallback);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	return [ref, w] as const;
}

// ── Columnas apiladas (partidas por día) ──
export function DayColumns({
	data,
	label,
}: {
	data: { date: string; finished: number; canceled: number }[];
	label: string;
}) {
	const [ref, w] = useWidth<HTMLDivElement>();
	const h = 170;
	const pad = 18;
	const max = Math.max(1, ...data.map((d) => d.finished + d.canceled));
	const slot = (w - 4) / Math.max(1, data.length);
	const bw = Math.max(3, Math.min(34, slot * 0.62));
	const every = Math.ceil(data.length / Math.max(2, Math.floor(w / 56)));
	const fmt = (d: string) => {
		const [, m, day] = d.split("-");
		return `${Number(day)}/${Number(m)}`;
	};

	return (
		<div ref={ref}>
			<svg className={s.columns} width={w} height={h + pad} viewBox={`0 0 ${w} ${h + pad}`} role="img" aria-label={label}>
				{[0.5, 1].map((f) => (
					<line key={f} x1="0" x2={w} y1={h - (h - 10) * f} y2={h - (h - 10) * f} stroke="var(--ar-linea)" strokeDasharray="3 4" />
				))}
				<line x1="0" x2={w} y1={h} y2={h} stroke="var(--ar-tinta)" strokeWidth="1.5" />
				{data.map((d, i) => {
					const x = 2 + i * slot + (slot - bw) / 2;
					const hf = (d.finished / max) * (h - 10);
					const hc = (d.canceled / max) * (h - 10);
					return (
						<g key={d.date}>
							<title>{`${fmt(d.date)}: ${d.finished} terminadas, ${d.canceled} canceladas`}</title>
							{hf > 0 && <rect x={x} y={h - hf} width={bw} height={hf} fill="var(--ar-teal)" />}
							{hc > 0 && <rect x={x} y={h - hf - hc} width={bw} height={hc} fill="var(--ar-tinta-3)" />}
							{i % every === 0 && (
								<text x={x + bw / 2} y={h + 14} textAnchor="middle" fontSize="10" fontFamily="var(--ar-maquina)" fill="var(--ar-tinta-2)">
									{fmt(d.date)}
								</text>
							)}
						</g>
					);
				})}
				<text x="2" y="10" fontSize="10" fontFamily="var(--ar-maquina)" fill="var(--ar-tinta-2)">
					{max}
				</text>
			</svg>
			<div className={s.legend} aria-hidden="true">
				<span>
					<i style={{ background: "var(--ar-teal)" }} />
					Terminadas
				</span>
				<span>
					<i style={{ background: "var(--ar-tinta-3)" }} />
					Canceladas
				</span>
			</div>
		</div>
	);
}

// ── Mapa de horas (7 días × 24 horas) ──
const DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function HeatGrid({ grid }: { grid: number[][] }) {
	const max = Math.max(1, ...grid.flat());
	const total = grid.flat().reduce((a, b) => a + b, 0);
	return (
		<div role="img" aria-label={`Partidas por día de la semana y hora. ${total} en total.`}>
			<div className={s.heat}>
				<span className={s.heatLabel} />
				{Array.from({ length: 24 }, (_, h) => (
					<span key={h} className={s.heatHour}>
						{h % 3 === 0 ? h : ""}
					</span>
				))}
				{grid.map((row, d) => (
					<div key={d} style={{ display: "contents" }}>
						<span className={s.heatLabel}>{DAYS[d]}</span>
						{row.map((v, h) => (
							<span
								key={h}
								title={`${DAYS[d]} a las ${h}:00 · ${v} partidas`}
								style={{
									background: v === 0 ? "color-mix(in srgb, var(--ar-tinta) 6%, transparent)" : `color-mix(in srgb, var(--ar-teal) ${18 + (v / max) * 82}%, transparent)`,
								}}
							/>
						))}
					</div>
				))}
			</div>
		</div>
	);
}

// ── Semáforo ──
export function Led({ level }: { level: "ok" | "warn" | "down" }) {
	return <span className={`${s.led} ${level === "warn" ? s.ledWarn : level === "down" ? s.ledDown : ""}`} aria-hidden="true" />;
}

// ── Paginación sencilla ──
export function Pager({
	page,
	lastPage,
	total,
	onPage,
}: {
	page: number;
	lastPage: number;
	total: number;
	onPage: (p: number) => void;
}) {
	if (lastPage <= 1) return null;
	return (
		<nav className={s.pagination} aria-label="Paginación">
			<button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
				← Anterior
			</button>
			<span>
				Página {page} de {lastPage} · {total} en total
			</span>
			<button type="button" disabled={page >= lastPage} onClick={() => onPage(page + 1)}>
				Siguiente →
			</button>
		</nav>
	);
}

// ── Líneas por día (varias series) ──
export function DayLines({
	dates,
	series,
	label,
}: {
	dates: string[];
	series: { name: string; color: string; values: number[] }[];
	label: string;
}) {
	const [ref, w] = useWidth<HTMLDivElement>();
	const h = 170;
	const max = Math.max(1, ...series.flatMap((x) => x.values));
	const n = Math.max(1, dates.length - 1);
	const every = Math.ceil(dates.length / Math.max(2, Math.floor(w / 60)));
	const fmt = (d: string) => {
		const [, m, day] = d.split("-");
		return `${Number(day)}/${Number(m)}`;
	};
	const y = (v: number) => h - 4 - (v / max) * (h - 16);

	return (
		<div ref={ref}>
			<svg className={s.columns} width={w} height={h + 18} viewBox={`0 0 ${w} ${h + 18}`} role="img" aria-label={label}>
				{[0.5, 1].map((f) => (
					<line key={f} x1="0" x2={w} y1={y(max * f)} y2={y(max * f)} stroke="var(--ar-linea)" strokeDasharray="3 4" />
				))}
				<line x1="0" x2={w} y1={h} y2={h} stroke="var(--ar-tinta)" strokeWidth="1.5" />
				{series.map((x) => (
					<polyline
						key={x.name}
						fill="none"
						stroke={x.color}
						strokeWidth="2.5"
						strokeLinejoin="round"
						points={x.values.map((v, i) => `${((i / n) * (w - 8) + 4).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
					/>
				))}
				{dates.map((d, i) =>
					i % every === 0 ? (
						<text key={d} x={(i / n) * (w - 8) + 4} y={h + 14} textAnchor="middle" fontSize="10" fontFamily="var(--ar-maquina)" fill="var(--ar-tinta-2)">
							{fmt(d)}
						</text>
					) : null,
				)}
				<text x="2" y="10" fontSize="10" fontFamily="var(--ar-maquina)" fill="var(--ar-tinta-2)">
					{max}
				</text>
			</svg>
			<div className={s.legend} aria-hidden="true">
				{series.map((x) => (
					<span key={x.name}>
						<i style={{ background: x.color }} />
						{x.name}
					</span>
				))}
			</div>
		</div>
	);
}

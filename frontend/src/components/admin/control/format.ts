// src/components/admin/control/format.ts
// Textos y formatos compartidos por la Sala de control

import type { ReportReason, WinnerKey } from "../../../types/admin";

export const WINNER_LABELS: Record<WinnerKey, string> = {
	boss: "Jefe",
	secretary: "Secretario",
	union: "Sindicato",
	intern: "Becaria",
	canceled: "Canceladas",
};

/** Tinta de cada rol (misma paleta que el resto de la web) */
export const WINNER_COLORS: Record<WinnerKey, string> = {
	boss: "var(--ar-jefe)",
	secretary: "var(--ar-secre)",
	union: "var(--ar-sind)",
	intern: "var(--ar-beca)",
	canceled: "var(--ar-tinta-2)",
};

/** Fondo de cada rol, para escribir encima en blanco */
export const WINNER_FILLS: Record<WinnerKey, string> = {
	boss: "var(--ar-relleno-jefe)",
	secretary: "var(--ar-relleno-secre)",
	union: "var(--ar-relleno-sind)",
	intern: "var(--ar-relleno-beca)",
	canceled: "var(--ar-relleno-gris)",
};

export const REASON_LABELS: Record<ReportReason, string> = {
	insults: "Insultos o acoso",
	cheating: "Trampas",
	abandon: "Abandona las partidas",
	name: "Nombre ofensivo",
	avatar: "Foto ofensiva",
	other: "Otro motivo",
};

export const ACTION_LABELS: Record<string, string> = {
	"user.create": "Creó la cuenta",
	"user.update": "Editó los datos",
	"user.delete": "Borró la cuenta",
	"user.temp_password": "Generó una contraseña temporal",
	"user.rename": "Cambió el nombre",
	"user.remove_avatar": "Quitó la foto",
	"user.suspend": "Suspendió la cuenta",
	"user.unsuspend": "Levantó la suspensión",
	"moderation.approve_name": "Aprobó el nombre",
	"moderation.approve_avatar": "Aprobó la foto",
	"report.resolved": "Resolvió una denuncia",
	"report.dismissed": "Descartó una denuncia",
	"room.close": "Cerró la sala",
	"announcement.publish": "Publicó un aviso",
	"announcement.withdraw": "Retiró un aviso",
	"maintenance.on": "Activó el mantenimiento",
	"maintenance.off": "Desactivó el mantenimiento",
	"system.clear_cache": "Vació la caché de analíticas",
	"export.users": "Exportó usuarios a CSV",
	"export.games": "Exportó partidas a CSV",
};

export const actionLabel = (a: string) => ACTION_LABELS[a] ?? a;

/** «22 min», «1 h 05 min» o «—» */
export function formatDuration(seconds: number | null | undefined): string {
	if (seconds == null) return "—";
	const m = Math.round(seconds / 60);
	if (m < 60) return `${m} min`;
	return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
}

/** «hace 5 min», «hace 2 h», «hace 3 días» */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
	if (!iso) return "nunca";
	const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
	if (s < 60) return "hace un momento";
	const m = Math.round(s / 60);
	if (m < 60) return `hace ${m} min`;
	const h = Math.round(m / 60);
	if (h < 24) return `hace ${h} h`;
	const d = Math.round(h / 24);
	if (d < 30) return `hace ${d} ${d === 1 ? "día" : "días"}`;
	return `el ${formatDate(iso)}`;
}

/** Minutos transcurridos desde una fecha, para salas en vivo */
export function minutesSince(iso: string | null | undefined, now = Date.now()): number | null {
	if (!iso) return null;
	return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
}

export function formatDate(iso: string | null | undefined): string {
	if (!iso) return "—";
	return new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
	if (!iso) return "—";
	return new Date(iso).toLocaleString("es-ES", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function formatTime(iso: string): string {
	return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

/** Hora si es de hoy; día y mes si es más antiguo */
export function formatWhen(iso: string): string {
	const d = new Date(iso);
	if (d.toDateString() === new Date().toDateString()) return formatTime(iso);
	return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }).replace(".", "");
}

/** Variación frente al periodo anterior: texto y sentido */
export function trend(value: number | null, prev: number | null): { text: string; dir: "up" | "down" | "flat" } {
	if (value == null || prev == null) return { text: "sin datos anteriores", dir: "flat" };
	if (prev === 0) return value === 0 ? { text: "igual que antes", dir: "flat" } : { text: "nuevo en este periodo", dir: "up" };
	const pct = Math.round(((value - prev) / prev) * 100);
	if (pct === 0) return { text: "igual que antes", dir: "flat" };
	return { text: `${pct > 0 ? "+" : ""}${pct} % frente al periodo anterior`, dir: pct > 0 ? "up" : "down" };
}

export function initials(name: string): string {
	return name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "?";
}

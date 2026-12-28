// src/types/admin.ts
// Tipos de la Sala de control (administración)

import type { CharacterLook } from "../components/character/pieces";

export type RoleKey = "boss" | "secretary" | "intern" | "union";
export type WinnerKey = RoleKey | "canceled";

export interface Paginated<T> {
	data: T[];
	meta: { current_page: number; last_page: number; total: number };
}

// ── Portada ──
export interface ActivityItem {
	type: "register" | "game" | "achievement" | "admin";
	at: string;
	user?: { id: number | null; name: string };
	gameId?: number;
	detail: string;
	target?: string | null;
}

export interface Overview {
	days: number;
	kpis: {
		users: { value: number; delta: number; prev: number; series: number[] };
		games: { value: number; prev: number; withBots: number; series: number[] };
		duration: { value: number | null; prev: number | null; series: (number | null)[] };
		playingNow: { value: number; rooms: number; inGame: number };
	};
	gamesPerDay: { date: string; finished: number; canceled: number }[];
	winRate: Record<WinnerKey, number>;
	pending: { reports: number; moderation: number };
	activity: ActivityItem[];
}

// ── Salas en vivo ──
export interface LivePlayer {
	id: string;
	userId: number | null;
	name: string;
	isDead: boolean;
	isGuest: boolean;
	isBot: boolean;
}

export interface LiveRoom {
	roomId: string;
	name: string;
	ownerName: string | null;
	status: "waiting" | "in_game";
	isPrivate: boolean;
	isDebug: boolean;
	maxPlayers: number;
	turnTimeout: number;
	round: number | null;
	turnOf: string | null;
	createdAt: string | null;
	startedAt: string | null;
	players: LivePlayer[];
}

// ── Analíticas ──
export interface AnalyticsData {
	win_rate: Record<WinnerKey, number>;
	top_cards: { id: number; name: string; total: number }[];
	user_growth: { date: string; registered: number; guests: number }[];
	social_auth: { google: number; discord: number; email: number };
	games_per_day: { date: string; finished: number; canceled: number }[];
	duration: {
		count: number;
		average: number | null;
		median: number | null;
		buckets: { label: string; count: number }[];
	};
	peak_hours: number[][];
	retention: {
		activePlayers: number;
		returning: number;
		returningRate: number;
		newPlayers: number;
		veteranPlayers: number;
	};
	players_per_game: { players: number; games: number }[];
}

// ── Cartas y logros ──
export interface CardStat {
	id: number;
	name: string;
	type: string | null;
	image: string | null;
	category: string | null;
	played: number;
	games: number;
	winRate: number | null;
	discovered: number;
}

export interface AchievementStat {
	id: string;
	count: number;
	percent: number;
	lastAt: string | null;
}

// ── Usuarios y expediente ──
export interface Suspension {
	since: string | null;
	until: string | null;
	reason: string | null;
}

export interface Dossier {
	id: number;
	username: string;
	email: string | null;
	look: CharacterLook;
	role: "user" | "admin";
	isGuest: boolean;
	joinedAt: string;
	lastSeenAt: string | null;
	totalXp: number;
	level: number;
	providers: string[];
	hasPassword: boolean;
	suspension: Suspension | null;
	stats: {
		games: number;
		wins: number;
		winRate: number;
		damage: number;
		eliminations: number;
		favouriteRole: RoleKey | null;
		lastGameAt: string | null;
		friends: number;
		achievements: number;
	};
	recentGames: { id: number; playedAt: string; role: RoleKey; won: boolean; canceled: boolean }[];
	reports: { received: number; pending: number; made: number };
	history: { id: number; action: string; admin: string; details: Record<string, unknown> | null; at: string }[];
}

// ── Moderación ──
export interface ModerationQueue {
	names: { userId: number; username: string; look: CharacterLook; word: string; since: string | null }[];
}

/** "avatar" solo queda en denuncias antiguas, de cuando había fotos */
export type ReportReason = "insults" | "cheating" | "abandon" | "name" | "avatar" | "other";

export interface PlayerReport {
	id: number;
	reporterId: number | null;
	reporterName: string;
	reportedId: number | null;
	reportedName: string;
	reportedLook: CharacterLook | null;
	reportedSuspended: boolean;
	gameId: number | null;
	roomId: string | null;
	reason: ReportReason;
	comment: string | null;
	status: "pending" | "resolved" | "dismissed";
	resolvedBy: string | null;
	resolvedAt: string | null;
	note: string | null;
	createdAt: string;
}

// ── Avisos ──
export interface PublicAnnouncement {
	announcement: { id: number; message: string; level: "info" | "warning" } | null;
	maintenance: { enabled: boolean; message: string | null };
}

export interface AnnouncementEntry {
	id: number;
	message: string;
	level: "info" | "warning";
	isActive: boolean;
	expiresAt: string | null;
	author: string | null;
	createdAt: string;
}

// ── Registro ──
export interface AdminActionEntry {
	id: number;
	adminId: number | null;
	adminName: string;
	action: string;
	targetType: string | null;
	targetId: string | null;
	targetLabel: string | null;
	details: Record<string, unknown> | null;
	at: string;
}

// ── Estado del sistema ──
export interface SystemStatus {
	checkedAt: string;
	app: { env: string; php: string; laravel: string; debug: boolean };
	services: { id: string; label: string; level: "ok" | "warn" | "down"; detail: string; ms: number | null }[];
	rooms: { active: number };
}

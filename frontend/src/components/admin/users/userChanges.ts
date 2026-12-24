// src/components/admin/users/userChanges.ts
// Compara los datos guardados de una cuenta con los del formulario de edición.

import { ACHIEVEMENTS } from "../../../data/app/achievements";
import type { UserRecord } from "../../../types/user";

export type Provider = "google" | "discord";
export type FieldKey = "username" | "email" | "role";
export type AchState = "unlocked" | "locked" | "grant" | "revoke";

export const PROVIDERS: { id: Provider; label: string }[] = [
	{ id: "google", label: "Google" },
	{ id: "discord", label: "Discord" },
];

export const FIELD_LABELS: Record<FieldKey, string> = { username: "Nombre", email: "Correo", role: "Tipo de cuenta" };
export const ROLE_NAMES: Record<string, string> = { user: "Usuario", admin: "Administración", guest: "Invitado" };

export const ACH_LABELS: Record<AchState, { one: string; many: string }> = {
	unlocked: { one: "Desbloqueado", many: "Desbloqueados" },
	locked: { one: "Bloqueado", many: "Bloqueados" },
	grant: { one: "Se dará", many: "Se darán" },
	revoke: { one: "Se quitará", many: "Se quitarán" },
};

export const ACTIVE_ACHIEVEMENTS = ACHIEVEMENTS.filter((a) => a.active);

export interface UserDraft {
	username: string;
	email: string;
	role: string;
	unlink: Provider[];
	resetXp: boolean;
	/** Incluye los logros ya retirados que tenga la cuenta, para no quitárselos al guardar */
	achievements: string[];
}

export const draftFrom = (u: UserRecord): UserDraft => ({
	username: u.username,
	email: u.email ?? "",
	role: u.role ?? "user",
	unlink: [],
	resetXp: false,
	achievements: u.achievements?.map((a) => String(a.id)) ?? [],
});

export function achState(id: string, base: UserDraft, draft: UserDraft): AchState {
	const had = base.achievements.includes(id);
	const has = draft.achievements.includes(id);
	if (had) return has ? "unlocked" : "revoke";
	return has ? "grant" : "locked";
}

/** Los espacios de los extremos no cuentan como cambio */
export const fieldValue = (draft: UserDraft, k: FieldKey) => draft[k].trim();

export function getChanges(base: UserDraft, draft: UserDraft) {
	const fields = (Object.keys(FIELD_LABELS) as FieldKey[]).filter((k) => fieldValue(draft, k) !== base[k]);
	const grant = ACTIVE_ACHIEVEMENTS.filter((a) => achState(a.id, base, draft) === "grant");
	const revoke = ACTIVE_ACHIEVEMENTS.filter((a) => achState(a.id, base, draft) === "revoke");
	const total = fields.length + draft.unlink.length + (draft.resetXp ? 1 : 0) + grant.length + revoke.length;
	return { fields, grant, revoke, total };
}

/** Solo lo que ha cambiado: así el historial apunta lo que se tocó de verdad */
export function toPayload(base: UserDraft, draft: UserDraft): Record<string, unknown> {
	const { fields, grant, revoke } = getChanges(base, draft);
	const payload: Record<string, unknown> = {};
	fields.forEach((k) => (payload[k] = fieldValue(draft, k)));
	if (draft.unlink.includes("google")) payload.unlinkGoogle = true;
	if (draft.unlink.includes("discord")) payload.unlinkDiscord = true;
	if (draft.resetXp) payload.resetXp = true;
	if (grant.length || revoke.length) payload.activeAchievements = draft.achievements;
	return payload;
}

export const countLabel = (n: number) => `${n} ${n === 1 ? "cambio" : "cambios"}`;

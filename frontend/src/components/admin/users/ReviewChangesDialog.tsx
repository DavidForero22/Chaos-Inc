// src/components/admin/users/ReviewChangesDialog.tsx
// Resumen de lo que va a cambiar en una cuenta, con el antes y el después, para confirmar el guardado.

import { useState, type ReactNode } from "react";
import { apiError } from "../../../hooks/admin/useAdminResource";
import type { Achievement } from "../../../data/app/achievements";
import ModalLayout from "../../ui/Modals/ModalLayout";
import { FIELD_LABELS, PROVIDERS, ROLE_NAMES, countLabel, fieldValue, getChanges, type FieldKey, type UserDraft } from "./userChanges";
import s from "./EditUserModal.module.css";

interface Props {
	base: UserDraft;
	draft: UserDraft;
	totalXp: number;
	onChange: (patch: Partial<UserDraft>) => void;
	onClose: () => void;
	onConfirm: () => Promise<void>;
}

function Line({ label, before, after, onUndo }: { label: string; before: string; after: string; onUndo: () => void }) {
	return (
		<div className={s.line}>
			<small>{label}</small>
			<p>
				<del>{before || "Vacío"}</del>
				<ins>{after}</ins>
			</p>
			<button type="button" className={s.undo} onClick={onUndo} aria-label={`Deshacer: ${label}`}>
				Deshacer
			</button>
		</div>
	);
}

function AchievementList({ title, items, revoked }: { title: string; items: Achievement[]; revoked?: boolean }) {
	if (items.length === 0) return null;
	return (
		<>
			<h3 className={s.reviewTitle}>
				{title} ({items.length})
			</h3>
			<ul className={`${s.mini} ${revoked ? s.miniRevoked : ""}`}>
				{items.map((a) => (
					<li key={a.id}>
						<img src={a.image} alt="" />
						{a.title}
					</li>
				))}
			</ul>
		</>
	);
}

const Warning = ({ children }: { children: ReactNode }) => <p className={s.warning}>{children}</p>;

export default function ReviewChangesDialog({ base, draft, totalXp, onChange, onClose, onConfirm }: Props) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const { fields, grant, revoke, total } = getChanges(base, draft);
	const show = (d: UserDraft, k: FieldKey) => (k === "role" ? (ROLE_NAMES[d.role] ?? d.role) : fieldValue(d, k));

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (busy) return;
		setBusy(true);
		setError("");
		try {
			await onConfirm();
		} catch (err) {
			setError(apiError(err));
			setBusy(false);
		}
	};

	return (
		<ModalLayout
			title={`¿Guardar ${countLabel(total)}?`}
			subtitle={`En la cuenta de ${base.username}`}
			tab="Revisar"
			onClose={onClose}
			onSubmit={submit}
			isLoading={busy}
			disableBackdropClick={busy}
			cancelText="Seguir editando"
			submitText="Confirmar"
			loadingText="Guardando…"
		>
			{fields.map((k) => (
				<Line key={k} label={FIELD_LABELS[k]} before={show(base, k)} after={show(draft, k)} onUndo={() => onChange({ [k]: base[k] })} />
			))}
			{PROVIDERS.filter((p) => draft.unlink.includes(p.id)).map((p) => (
				<Line
					key={p.id}
					label={p.label}
					before="Vinculado"
					after="Sin vincular"
					onUndo={() => onChange({ unlink: draft.unlink.filter((x) => x !== p.id) })}
				/>
			))}
			{draft.resetXp && <Line label="Experiencia" before={`${totalXp} XP`} after="0 XP" onUndo={() => onChange({ resetXp: false })} />}

			<AchievementList title="Logros que se darán" items={grant} />
			<AchievementList title="Logros que se quitarán" items={revoke} revoked />

			{draft.role === "admin" && base.role !== "admin" && <Warning>Tendrá acceso completo a la administración.</Warning>}
			{base.role === "admin" && draft.role !== "admin" && <Warning>Perderá el acceso a la administración.</Warning>}
			{draft.resetXp && <Warning>La experiencia borrada no se puede recuperar.</Warning>}
			{error && (
				<p className={s.warning} role="alert">
					{error}
				</p>
			)}
		</ModalLayout>
	);
}

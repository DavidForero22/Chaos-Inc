// src/components/admin/control/dialogs.tsx
// Diálogos de acciones sobre una cuenta: suspender, renombrar, confirmar y contraseña temporal.

import { useState } from "react";
import api from "../../../api/axios";
import { apiError } from "../../../hooks/admin/useAdminResource";
import { useToastStore } from "../../../store/ui/useToastStore";
import ModalLayout from "../../ui/Modals/ModalLayout";
import s from "./ControlRoom.module.css";

const DURATIONS: { v: number | null; label: string }[] = [
	{ v: 1, label: "1 día" },
	{ v: 3, label: "3 días" },
	{ v: 7, label: "1 semana" },
	{ v: 30, label: "1 mes" },
	{ v: null, label: "Indefinida" },
];

export function SuspendDialog({
	user,
	defaultReason = "",
	onClose,
	onDone,
}: {
	user: { id: number; username: string };
	defaultReason?: string;
	onClose: () => void;
	onDone: () => void;
}) {
	const showToast = useToastStore((st) => st.showToast);
	const [days, setDays] = useState<number | null>(7);
	const [reason, setReason] = useState(defaultReason);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (reason.trim().length < 3) {
			setError("Escribe el motivo: la persona lo verá al intentar entrar.");
			return;
		}
		setBusy(true);
		setError("");
		try {
			const res = await api.post(`/admin/users/${user.id}/suspend`, { days, reason: reason.trim() }, { hideLoader: true } as any);
			showToast(res.data?.message ?? "Cuenta suspendida.", "success");
			onDone();
		} catch (err) {
			setError(apiError(err));
		} finally {
			setBusy(false);
		}
	};

	return (
		<ModalLayout
			title="Suspender cuenta"
			subtitle={user.username}
			onClose={onClose}
			onSubmit={submit}
			isLoading={busy}
			submitText="Suspender"
			loadingText="Suspendiendo…"
		>
			<div className={s.stack} style={{ lineHeight: 1.4 }}>
				<p className={s.dialogText}>
					No podrá entrar ni jugar mientras dure. Si está en una sala de espera, saldrá de ella. Siempre puedes levantar la suspensión antes.
				</p>
				<div className={s.field}>
					Duración
					<div className={s.chips} role="group" aria-label="Duración">
						{DURATIONS.map((d) => (
							<button key={String(d.v)} type="button" className={s.chipBtn} aria-pressed={days === d.v} onClick={() => setDays(d.v)}>
								{d.label}
							</button>
						))}
					</div>
				</div>
				<label className={s.field}>
					Motivo (lo verá la persona)
					<textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} placeholder="Por ejemplo: insultos reiterados en el chat de la partida." required />
				</label>
				{error && (
					<p className={s.bad} role="alert" style={{ margin: 0, fontWeight: 700 }}>
						{error}
					</p>
				)}
			</div>
		</ModalLayout>
	);
}

export function RenameDialog({
	user,
	onClose,
	onDone,
}: {
	user: { id: number; username: string };
	onClose: () => void;
	onDone: (newName: string) => void;
}) {
	const showToast = useToastStore((st) => st.showToast);
	const [name, setName] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setBusy(true);
		setError("");
		try {
			const res = await api.post(`/admin/users/${user.id}/rename`, { username: name.trim() || null }, { hideLoader: true } as any);
			showToast(res.data?.message ?? "Nombre cambiado.", "success");
			onDone(res.data?.username ?? name);
		} catch (err) {
			setError(apiError(err));
		} finally {
			setBusy(false);
		}
	};

	return (
		<ModalLayout title="Cambiar nombre" subtitle={user.username} onClose={onClose} onSubmit={submit} isLoading={busy} submitText="Cambiar" loadingText="Cambiando…">
			<div className={s.stack} style={{ lineHeight: 1.4 }}>
				<label className={s.field}>
					Nombre nuevo
					<input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={`Vacío: Empleado_${user.id}`} />
				</label>
				<p className={s.muted} style={{ margin: 0, fontSize: ".85rem" }}>
					De 3 a 20 letras, números, guiones o guiones bajos. Si lo dejas vacío se le pondrá un nombre neutro.
				</p>
				{error && (
					<p className={s.bad} role="alert" style={{ margin: 0, fontWeight: 700 }}>
						{error}
					</p>
				)}
			</div>
		</ModalLayout>
	);
}

export function ConfirmDialog({
	title,
	subtitle,
	text,
	confirmText,
	onClose,
	onConfirm,
	danger,
}: {
	title: string;
	subtitle: string;
	text: string;
	confirmText: string;
	onClose: () => void;
	onConfirm: () => Promise<void>;
	danger?: boolean | string;
}) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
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
		<ModalLayout title={title} subtitle={subtitle} onClose={onClose} onSubmit={submit} isLoading={busy} submitText={confirmText} loadingText="Un momento…" danger={danger}>
			<p className={s.dialogText} style={{ lineHeight: 1.5 }}>
				{text}
			</p>
			{error && (
				<p className={s.bad} role="alert" style={{ margin: 0, fontWeight: 700 }}>
					{error}
				</p>
			)}
		</ModalLayout>
	);
}

export function TempPasswordDialog({ username, password, onClose }: { username: string; password: string; onClose: () => void }) {
	const [copied, setCopied] = useState(false);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(password);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};

	return (
		<ModalLayout title="Contraseña temporal" subtitle={username} onClose={onClose} closeOnly>
			<div className={s.stack} style={{ lineHeight: 1.4 }}>
				<p className={s.dialogText}>Pásasela por un canal privado. Solo se muestra esta vez. Recomiéndale cambiarla desde su perfil al entrar.</p>
				<div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
					<code style={{ padding: "8px 12px", background: "var(--ar-campo)", border: "2px solid var(--ar-tinta)", fontSize: "1.1rem", letterSpacing: ".06em", userSelect: "all" }}>
						{password}
					</code>
					<button type="button" className="ar-btn ar-btn--sm" onClick={copy}>
						{copied ? "Copiada" : "Copiar"}
					</button>
				</div>
			</div>
		</ModalLayout>
	);
}

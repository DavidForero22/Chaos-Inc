// src/components/report/ReportPlayerDialog.tsx
// Denunciar a otro jugador ante la administración.

import { useState } from "react";
import api from "../../api/axios";
import { useToastStore } from "../../store/ui/useToastStore";
import ModalLayout from "../ui/Modals/ModalLayout";
import styles from "../ui/Modals/ModalLayout.module.css";

const REASONS = [
	{ v: "insults", label: "Insultos o acoso" },
	{ v: "cheating", label: "Trampas" },
	{ v: "abandon", label: "Abandona las partidas" },
	{ v: "name", label: "Nombre ofensivo" },
	{ v: "avatar", label: "Foto ofensiva" },
	{ v: "other", label: "Otro motivo" },
];

interface Props {
	reportedName: string;
	reportedUserId?: number | null;
	gameId?: number | null;
	roomId?: string | null;
	onClose: () => void;
}

export default function ReportPlayerDialog({ reportedName, reportedUserId, gameId, roomId, onClose }: Props) {
	const showToast = useToastStore((s) => s.showToast);
	const [reason, setReason] = useState("insults");
	const [comment, setComment] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setBusy(true);
		setError("");
		try {
			const res = await api.post(
				"/reports",
				{
					reported_user_id: reportedUserId ?? null,
					reported_name: reportedName,
					game_id: gameId ?? null,
					room_id: roomId ?? null,
					reason,
					comment: comment.trim() || null,
				},
				{ hideLoader: true } as any,
			);
			showToast(res.data?.message ?? "Denuncia enviada.", "success");
			onClose();
		} catch (err: any) {
			const data = err?.response?.data;
			const first = data?.errors ? (Object.values(data.errors)[0] as string[])?.[0] : null;
			setError(first ?? data?.message ?? "No se ha podido enviar la denuncia.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<ModalLayout
			title="Denunciar"
			subtitle={reportedName}
			onClose={onClose}
			onSubmit={submit}
			isLoading={busy}
			submitText="Enviar denuncia"
			loadingText="Enviando…"
		>
			<label className={styles.label} htmlFor="report-reason">
				Motivo
			</label>
			<select id="report-reason" className={styles.input} value={reason} onChange={(e) => setReason(e.target.value)}>
				{REASONS.map((r) => (
					<option key={r.v} value={r.v}>
						{r.label}
					</option>
				))}
			</select>

			<label className={`${styles.label} ${styles.labelSpaced}`} htmlFor="report-comment">
				Qué ha pasado (opcional)
			</label>
			<textarea
				id="report-comment"
				className={styles.input}
				value={comment}
				onChange={(e) => setComment(e.target.value)}
				maxLength={500}
				rows={3}
				placeholder="Cuéntalo en pocas palabras."
				style={{ resize: "vertical", lineHeight: 1.4 }}
			/>
			<p className={styles.hint}>Solo lo verá la administración. Las denuncias falsas también se revisan.</p>
			{error && (
				<p className={styles.error} role="alert">
					{error}
				</p>
			)}
		</ModalLayout>
	);
}

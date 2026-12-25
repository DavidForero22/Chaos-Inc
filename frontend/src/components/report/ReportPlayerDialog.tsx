// src/components/report/ReportPlayerDialog.tsx
// Denunciar a otro jugador ante la administración.

import { useState } from "react";
import api from "../../api/axios";
import { useToastStore } from "../../store/ui/useToastStore";
import ModalLayout from "../ui/Modals/ModalLayout";
import styles from "../ui/Modals/ModalLayout.module.css";
import { t } from "../../i18n";

const REASONS = [
	{ v: "insults", get label() { return t("profile:reportPlayerDialog.1_label"); } },
	{ v: "cheating", get label() { return t("profile:reportPlayerDialog.2_label"); } },
	{ v: "abandon", get label() { return t("profile:reportPlayerDialog.3_label"); } },
	{ v: "name", get label() { return t("profile:reportPlayerDialog.4_label"); } },
	{ v: "other", get label() { return t("profile:reportPlayerDialog.5_label"); } },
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
			showToast(res.data?.message ?? t("profile:reportPlayerDialog.denunciaEnviada"), "success");
			onClose();
		} catch (err: any) {
			const data = err?.response?.data;
			const first = data?.errors ? (Object.values(data.errors)[0] as string[])?.[0] : null;
			setError(first ?? data?.message ?? t("profile:reportPlayerDialog.noSeHaPodidoEnviarLa"));
		} finally {
			setBusy(false);
		}
	};

	return (
		<ModalLayout
			title={t("profile:reportPlayerDialog.denunciar")}
			subtitle={reportedName}
			onClose={onClose}
			onSubmit={submit}
			isLoading={busy}
			submitText={t("profile:reportPlayerDialog.enviarDenuncia")}
			loadingText={t("profile:reportPlayerDialog.enviando")}
		>
			<label className={styles.label} htmlFor="report-reason">{t("profile:reportPlayerDialog.motivo")}</label>
			<select id="report-reason" className={styles.input} value={reason} onChange={(e) => setReason(e.target.value)}>
				{REASONS.map((r) => (
					<option key={r.v} value={r.v}>
						{r.label}
					</option>
				))}
			</select>

			<label className={`${styles.label} ${styles.labelSpaced}`} htmlFor="report-comment">{t("profile:reportPlayerDialog.queHaPasadoOpcional")}</label>
			<textarea
				id="report-comment"
				className={styles.input}
				value={comment}
				onChange={(e) => setComment(e.target.value)}
				maxLength={500}
				rows={3}
				placeholder={t("profile:reportPlayerDialog.cuentaloEnPocasPalabras")}
				style={{ resize: "vertical", lineHeight: 1.4 }}
			/>
			<p className={styles.hint}>{t("profile:reportPlayerDialog.soloLoVeraLaAdministracionLas")}</p>
			{error && (
				<p className={styles.error} role="alert">
					{error}
				</p>
			)}
		</ModalLayout>
	);
}

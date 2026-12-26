// src/components/admin/users/EditUserModal.tsx
// Edición de una cuenta en una sola hoja: datos, accesos y experiencia a un lado y el álbum
// de logros al otro. Nada se aplica hasta confirmar el resumen de cambios.

import { useId, useCallback, useEffect, useState } from "react";
import AnimatedOverlay from "../../../layouts/site-overlay/AnimatedOverlay";
import { useModalOverlay } from "../../../hooks/ui/useModalOverlay";
import { useUsersData } from "../../../hooks/admin/useUsersData";
import type { UserRecord } from "../../../types/user";
import { levelFromXp } from "../../../utils/experience";
import { ConfirmDialog } from "../control/dialogs";
import { ModalShellHeader } from "../../ui/Modals/ModalLayout";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import AchievementAlbum from "./AchievementAlbum";
import ReviewChangesDialog from "./ReviewChangesDialog";
import {
	PROVIDERS,
	ROLE_NAMES,
	countLabel,
	draftFrom,
	fieldValue,
	getChanges,
	toPayload,
	type FieldKey,
	type Provider,
	type UserDraft,
} from "./userChanges";
import base from "../../ui/Modals/ModalLayout.module.css";
import s from "./EditUserModal.module.css";

interface EditUserModalProps {
	user: UserRecord;
	onClose: () => void;
	/** Recibe solo los campos que han cambiado */
	onSave: (id: number, data: any) => Promise<void>;
}

export default function EditUserModal({ user, onClose, onSave }: EditUserModalProps) {
	const id = useId();
	const { getUserById } = useUsersData();
	const [saved, setSaved] = useState<{ user: UserRecord; draft: UserDraft } | null>(null);
	const [draft, setDraft] = useState<UserDraft | null>(null);
	const [failed, setFailed] = useState(false);
	const [step, setStep] = useState<"edit" | "review" | "discard">("edit");

	const load = useCallback(async () => {
		setFailed(false);
		try {
			const full: UserRecord = await getUserById(user.id);
			const initial = draftFrom(full);
			setSaved({ user: full, draft: initial });
			setDraft(initial);
		} catch {
			// Sin los datos reales no se deja editar: se podrían quitar logros sin querer
			setFailed(true);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [user.id]);

	useEffect(() => {
		load();
	}, [load]);

	const total = saved && draft ? getChanges(saved.draft, draft).total : 0;
	const dirty = total > 0;

	// Con cambios sin guardar, Escape y el clic fuera preguntan antes de cerrar
	const { isClosing, closeAnimated } = useModalOverlay(onClose, dirty || step !== "edit");
	const requestClose = () => (dirty ? setStep("discard") : closeAnimated());

	useEffect(() => {
		if (!dirty || step !== "edit") return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setStep("discard");
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [dirty, step]);

	// Si en el resumen se deshace todo, no queda nada que confirmar
	useEffect(() => {
		if (step === "review" && !dirty) setStep("edit");
	}, [step, dirty]);

	const change = (patch: Partial<UserDraft>) => setDraft((d) => d && { ...d, ...patch });

	/** Pone o quita un valor de la lista, siempre sobre el último estado */
	const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
	const toggleAchievement = (id: string) => setDraft((d) => d && { ...d, achievements: flip(d.achievements, id) });
	const toggleUnlink = (p: Provider) => setDraft((d) => d && { ...d, unlink: flip(d.unlink, p) });

	const submit = (e: React.FormEvent) => {
		e.preventDefault();
		if (dirty) setStep("review");
	};

	const renderField = (k: FieldKey, label: string) => {
		if (!saved || !draft) return null;
		const before = saved.draft[k];
		const changed = fieldValue(draft, k) !== before;
		return (
			<div className={`${s.field} ${changed ? s.changed : ""}`}>
				<label htmlFor={`edit-${k}`}>{label}</label>
				{k === "role" ? (
					<select id="edit-role" value={draft.role} onChange={(e) => change({ role: e.target.value })}>
						<option value="user">{ROLE_NAMES.user}</option>
						<option value="admin">{ROLE_NAMES.admin}</option>
						{(saved.user.isGuest || before === "guest") && <option value="guest">{ROLE_NAMES.guest}</option>}
					</select>
				) : (
					<input
						id={`edit-${k}`}
						type={k === "email" ? "email" : "text"}
						value={draft[k]}
						onChange={(e) => change({ [k]: e.target.value })}
						// El servidor no admite dejar vacío un dato que ya existe
						required={before !== ""}
						maxLength={k === "username" ? 30 : 255}
						autoComplete="off"
					/>
				)}
				{changed && <span className={s.before}>Antes: {(k === "role" ? ROLE_NAMES[before] : before) || "vacío"}</span>}
			</div>
		);
	};

	const renderAccess = (p: { id: Provider; label: string }) => {
		if (!saved || !draft) return null;
		const linked = saved.user.socialAccounts?.some((a) => a.provider === p.id);
		const marked = draft.unlink.includes(p.id);
		const locked = linked && !saved.user.hasPassword;
		return (
			<div key={p.id} className={`${s.access} ${marked ? s.marked : ""}`}>
				<span>
					<b>{p.label}</b>
					<small>{!linked ? "Sin vincular" : marked ? "Se desvinculará" : locked ? "Vinculado. Para quitarlo necesita antes una contraseña temporal" : "Vinculado"}</small>
				</span>
				{linked && (
					<button
						type="button"
						className={s.small}
						disabled={locked}
						aria-label={marked ? `No desvincular ${p.label}` : `Desvincular ${p.label}`}
						onClick={() => toggleUnlink(p.id)}
					>
						{marked ? "Deshacer" : "Desvincular"}
					</button>
				)}
			</div>
		);
	};

	const xp = saved?.user.totalXp ?? 0;

	return (
		<>
			<AnimatedOverlay
				isClosing={isClosing}
				onBackdropClick={(e) => e.target === e.currentTarget && requestClose()}
				sheetOnMobile
				ariaLabelledby={`${id}-title`}
				ariaDescribedby={`${id}-description`}
			>
				<div className={`${base.card} ${s.wide}`}>
					<div className={base.tab} aria-hidden="true">
						Editar datos
					</div>
					<div className={base.sheet}>
						<ModalShellHeader id={id} title={saved?.user.username ?? user.username} subtitle={`Expediente nº ${user.id}`} onClose={requestClose} />

						<form className={base.formWrapper} onSubmit={submit} aria-label="Editar datos">
							{saved && draft ? (
								<div className={s.columns}>
									<div className={s.side}>
										<h3 className={s.heading}>Datos</h3>
										{renderField("username", "Nombre de usuario")}
										{renderField("email", "Correo")}
										{renderField("role", "Tipo de cuenta")}

										<h3 className={s.heading}>Accesos</h3>
										{PROVIDERS.map(renderAccess)}
										<div className={s.access}>
											<span>
												<b>Contraseña</b>
												<small>{saved.user.hasPassword ? "Tiene contraseña" : "No tiene"}</small>
											</span>
										</div>

										<h3 className={s.heading}>Experiencia</h3>
										<div className={`${s.access} ${draft.resetXp ? s.marked : ""}`}>
											<span>
												<b>{xp} XP</b>
												<small>{draft.resetXp ? "Se pondrá a cero" : `Nivel ${levelFromXp(xp)}`}</small>
											</span>
											{xp > 0 && (
												<button type="button" className={s.small} onClick={() => change({ resetXp: !draft.resetXp })}>
													{draft.resetXp ? "Deshacer" : "Poner a cero"}
												</button>
											)}
										</div>
									</div>
									<div className={s.main}>
										<h3 className={s.heading}>Logros</h3>
										<AchievementAlbum
											base={saved.draft}
											draft={draft}
											onToggle={toggleAchievement}
										/>
									</div>
								</div>
							) : failed ? (
								<div className={s.failed} role="alert">
									<p>No se han podido cargar los datos de esta cuenta.</p>
									<button type="button" className="ar-btn ar-btn--sm" onClick={load}>
										Reintentar
									</button>
								</div>
							) : (
								<SkeletonRegion label={`Cargando a ${user.username}`}>
									<div className={s.columns}>
										<div className={`${s.side} ${s.loading}`}>
											{[0, 1, 2, 3, 4].map((i) => (
												<Skel key={i} h={44} />
											))}
										</div>
										<div className={s.main}>
											<div className={s.grid}>
												{Array.from({ length: 10 }, (_, i) => (
													<Skel key={i} h={104} />
												))}
											</div>
										</div>
									</div>
								</SkeletonRegion>
							)}

							<div className={`${base.footer} ${s.footer}`}>
								<span className={dirty ? s.count : s.countNone} role="status">
									{dirty ? `${countLabel(total)} sin guardar` : "Sin cambios"}
								</span>
								<div className={base.actions}>
									<button type="button" className={base.btnSecondary} onClick={requestClose}>
										Cancelar
									</button>
									<button type="submit" className={base.btnPrimary} disabled={!dirty}>
										Guardar cambios
									</button>
								</div>
							</div>
						</form>
					</div>
				</div>
			</AnimatedOverlay>

			{step === "review" && saved && draft && dirty && (
				<ReviewChangesDialog
					base={saved.draft}
					draft={draft}
					totalXp={xp}
					onChange={change}
					onClose={() => setStep("edit")}
					onConfirm={() => onSave(user.id, toPayload(saved.draft, draft))}
				/>
			)}
			{step === "discard" && (
				<ConfirmDialog
					title="¿Descartar los cambios?"
					subtitle={user.username}
					text={`Tienes ${countLabel(total)} sin guardar. Si cierras ahora, se perderán.`}
					confirmText="Descartar"
					onClose={() => setStep("edit")}
					onConfirm={async () => onClose()}
				/>
			)}
		</>
	);
}

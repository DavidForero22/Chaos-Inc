// src/components/rooms/CreateRoomFormFields.tsx
import React from "react";
import styles from "../ui/Modals/ModalLayout.module.css";
import { t } from "../../i18n";

interface FormData {
	name: string;
	is_private: boolean;
	password: string;
	keep_password: boolean;
	max_players: number;
	turn_timeout: number;
	is_debug: boolean;
	can_invite: boolean;
}

interface CreateRoomFormFieldsProps {
	formData: FormData;
	setFormData: React.Dispatch<React.SetStateAction<FormData>>;
	isAdmin: boolean;
	isEditing: boolean;
	originalIsPrivate: boolean;
	/** Errores de validación del servidor, por campo */
	fieldErrors?: Record<string, string[]>;
}

export default function CreateRoomFormFields({
	formData,
	setFormData,
	isAdmin,
	isEditing,
	originalIsPrivate,
	fieldErrors = {},
}: CreateRoomFormFieldsProps) {
	const errorOf = (field: "name" | "password") =>
		fieldErrors[field] && (
			<p id={`room-${field}-error`} className={styles.fieldError} role="alert">
				{fieldErrors[field][0]}
			</p>
		);

	return (
		<>
			{/* Campo 1: Nombre */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum}>1.</span>
				<div className={styles.fieldWrap}>
					<label
						className={`${styles.label} ${styles.labelFirst}`}
						htmlFor="room-name"
					>{t("rooms:createRoomFormFields.nombreDeLaSala")}</label>
					<input
						id="room-name"
						className={styles.input}
						type="text"
						placeholder={t("rooms:createRoomFormFields.escribeElNombre")}
						required
						minLength={3}
						maxLength={50}
						autoFocus
						value={formData.name}
						onChange={(e) => setFormData({ ...formData, name: e.target.value })}
						aria-invalid={!!fieldErrors.name}
						aria-describedby="room-name-error"
					/>
					{errorOf("name")}
				</div>
			</div>

			{/* Campo 2: Privacidad */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum}>2.</span>
				<div className={styles.fieldWrap}>
					<span className={styles.label}>{t("rooms:createRoomFormFields.privacidad")}</span>

					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: "16px",
							marginTop: "8px",
						}}
					>
						{/* Checkbox: Sala Privada */}
						<label
							style={{
								display: "flex",
								alignItems: "center",
								gap: "8px",
								cursor: "pointer",
							}}
						>
							<input
								type="checkbox"
								checked={formData.is_private}
								onChange={(e) =>
									setFormData({ ...formData, is_private: e.target.checked })
								}
								style={{ cursor: "pointer", width: "24px", height: "24px" }}
							/>
							<span
								style={{
									fontSize: "0.8rem",
									color: "var(--ar-tinta)",
									fontWeight: "bold",
								}}
							>{t("rooms:createRoomFormFields.salaPrivada")}</span>
						</label>
						{/* Checkbox: Mantener Contraseña */}
						{isEditing && formData.is_private && originalIsPrivate && (
							<label
								style={{
									display: "flex",
									alignItems: "center",
									gap: "8px",
									cursor: "pointer",
								}}
							>
								<input
									type="checkbox"
									checked={formData.keep_password}
									onChange={(e) => {
										setFormData({
											...formData,
											keep_password: e.target.checked,
											password: e.target.checked ? "" : formData.password,
										});
									}}
									style={{ cursor: "pointer", width: "24px", height: "24px" }}
								/>
								<span
									style={{
										fontSize: "0.8rem",
										color: "var(--ar-tinta)",
										fontWeight: "bold",
									}}
								>{t("rooms:createRoomFormFields.mantenerContrasena")}</span>
							</label>
						)}{" "}
					</div>

					{/* Input de Contraseña */}
					{formData.is_private && (
						<div>
							<input
								id="room-password"
								autoComplete="new-password"
								className={styles.input}
								style={{
									marginTop: "8px",
									opacity: isEditing && formData.keep_password ? 0.5 : 1,
									cursor:
										isEditing && formData.keep_password
											? "not-allowed"
											: "text",
								}}
								type="password"
								placeholder="••••••••"
								// Solo es obligatorio si no esta editando, o si edita pero descarta "Mantener"
								required={!isEditing || !formData.keep_password}
								disabled={isEditing && formData.keep_password}
								minLength={8}
								maxLength={128}
								value={formData.password}
								onChange={(e) =>
									setFormData({ ...formData, password: e.target.value })
								}
								aria-label={t("rooms:createRoomFormFields.contrasenaDeLaSala")}
								aria-invalid={!!fieldErrors.password}
								aria-describedby="room-password-error"
							/>
							{errorOf("password")}
							<p className={styles.hint}>{t("rooms:createRoomFormFields.minimo8Caracteres")}</p>
						</div>
					)}
				</div>
			</div>

			{/* Campo 3: Aforo */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum}>3.</span>
				<div className={styles.fieldWrap}>
					<label className={styles.label} htmlFor="max-players">{t("rooms:createRoomFormFields.aforoMaximoPermitido")}{" "}<span style={{ color: "var(--ar-teal)", fontSize: "0.9rem" }}>
							{t("rooms:createRoomFormFields.jugadores", { count: formData.max_players })}
						</span>
					</label>
					<input
						id="max-players"
						type="range"
						min="3"
						max="6"
						style={{ width: "100%", marginTop: "8px", accentColor: "var(--ar-teal)" }}
						value={formData.max_players}
						onChange={(e) =>
							setFormData({
								...formData,
								max_players: parseInt(e.target.value),
							})
						}
					/>
				</div>
			</div>

			{/* Campo 4: Tiempo */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum}>4.</span>
				<div className={styles.fieldWrap}>
					<label className={styles.label} htmlFor="turn-timeout">{t("rooms:createRoomFormFields.tiempoLimiteDeTurno")}{" "}<span style={{ color: "var(--ar-teal)", fontSize: "0.9rem" }}>
							{/* Mostrar el valor en segundos */}
							{t("rooms:createRoomFormFields.segundos", { count: formData.turn_timeout })}
						</span>
					</label>
					<input
						id="turn-timeout"
						type="range"
						min="60"
						max="120"
						step="5"
						style={{ width: "100%", marginTop: "8px", accentColor: "var(--ar-teal)" }}
						value={formData.turn_timeout}
						onChange={(e) =>
							setFormData({
								...formData,
								turn_timeout: parseInt(e.target.value),
							})
						}
					/>
				</div>
			</div>

			{/* Campo 5: Invitaciones */}
			<div className={styles.fieldRow}>
				<span className={styles.annexNum}>5.</span>
				<div className={styles.fieldWrap}>
					<span className={styles.label}>{t("rooms:createRoomFormFields.invitaciones")}</span>
					<label className={styles.check}>
						<input
							type="checkbox"
							checked={formData.can_invite}
							onChange={(e) => setFormData({ ...formData, can_invite: e.target.checked })}
							aria-describedby="room-invites-hint"
						/>
						{t("rooms:createRoomFormFields.cualquieraPuedeInvitar")}
					</label>
					<p id="room-invites-hint" className={styles.hint}>{t("rooms:createRoomFormFields.sinMarcarSoloInvitasTu")}</p>
				</div>
			</div>

			{/* Campo 6: Modo debug — solo visible para admins */}
			{isAdmin && (
				<div className={styles.fieldRow}>
					<span className={styles.annexNum}>6.</span>
					<div className={styles.fieldWrap}>
						<span className={styles.label}>{t("rooms:createRoomFormFields.opcionesDeAdministrador")}</span>
						<label
							style={{
								display: "flex",
								alignItems: "center",
								gap: "8px",
								marginTop: "8px",
								cursor: "pointer",
							}}
						>
							<input
								type="checkbox"
								checked={formData.is_debug}
								onChange={(e) =>
									setFormData({ ...formData, is_debug: e.target.checked })
								}
								style={{ cursor: "pointer", width: "24px", height: "24px", accentColor: "var(--ar-jefe)" }}
							/>
							<span
								style={{
									fontSize: "0.8rem",
									color: "var(--ar-jefe)",
									fontWeight: "bold",
								}}
							>{t("rooms:createRoomFormFields.partidaDePruebas")}</span>
						</label>
						{formData.is_debug && (
							<p
								className={styles.hint}
								style={{ color: "var(--ar-jefe)", marginTop: "6px" }}
							>{t("rooms:createRoomFormFields.tendrasAccesoAlMenuDeDepuracion")}</p>
						)}
					</div>
				</div>
			)}
		</>
	);
}

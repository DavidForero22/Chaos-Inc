// src/components/rooms/SoloGameModal.tsx
// Empezar una partida contra bots: cuántos se sientan a la mesa.
// Accesibilidad comprobada: SI

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useRoomStore } from "../../store/room/useRoomStore.ts";
import ModalLayout from "../ui/Modals/ModalLayout.tsx";
import layout from "../ui/Modals/ModalLayout.module.css";
import styles from "./SoloGameModal.module.css";
import { SOLO_XP_SHARE } from "../../utils/experience.ts";
import { t } from "../../i18n/index.ts";

const TABLE_SIZES = [5, 6];

export default function SoloGameModal({ onClose }: { onClose: () => void }) {
	const navigate = useNavigate();
	const [players, setPlayers] = useState(TABLE_SIZES[0]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		setIsLoading(true);
		try {
			const { data } = await api.post("/solo", { players });
			localStorage.setItem("game_token", data.game_token);
			useRoomStore.getState().setRoomId(data.room_id);
			useRoomStore.setState({ hasToken: true, room: null, isJoining: false });
			navigate(`/game/${data.room_id}`);
		} catch (err: any) {
			setError(err.response?.data?.error || err.response?.data?.message || t("rooms:soloGameModal.noHemosPodidoEmpezar"));
			setIsLoading(false);
		}
	};

	return (
		<ModalLayout
			title={t("rooms:soloGameModal.jugarContraBots")}
			subtitle={t("rooms:soloGameModal.solicitudDeCompaneros")}
			onClose={onClose}
			onSubmit={handleSubmit}
			isLoading={isLoading}
			submitText={t("rooms:soloGameModal.empezar")}
			loadingText={t("rooms:soloGameModal.repartiendo")}
		>
			<fieldset className={styles.sizes}>
				<legend className={`${layout.label} ${layout.labelFirst}`}>{t("rooms:soloGameModal.cuantosSoisEnLaMesa")}</legend>
				{TABLE_SIZES.map((size) => (
					<label key={size} className={styles.size}>
						<input type="radio" name="players" value={size} checked={players === size} onChange={() => setPlayers(size)} />
						<span>
							<strong>{t("rooms:soloGameModal.jugadores", { count: size })}</strong>
							<span className={styles.detail}>{t("rooms:soloGameModal.tuYBots", { bots: size - 1 })}</span>
						</span>
					</label>
				))}
			</fieldset>

			<ul className={styles.rules}>
				<li>{t("rooms:soloGameModal.tuRolSaleAlAzar")}</li>
				<li>{t("rooms:soloGameModal.sinLimiteDeTiempo")}</li>
				<li>{t("rooms:soloGameModal.experienciaEnSolitario", { share: SOLO_XP_SHARE })}</li>
			</ul>

			{error && (
				<p className={layout.error} role="alert">
					⚠ {error}
				</p>
			)}
		</ModalLayout>
	);
}

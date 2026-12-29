// src/hooks/game/useGameSockets.ts

import { useToastStore } from "../../../store/ui/useToastStore";
import { useEffect } from "react";
import echo from "../../../echo";
import { logWithTime } from "../../../utils/logger";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { cancelSync, onStateChanged, requestSync } from "../../../store/game/liveSync.ts";
import { useNotificationStore } from "../../../store/ui/useNotificationStore.ts";
import { useGameEventParser } from "../core/useGameEventParser.ts";

import api from "../../../api/axios.ts";
import { ACHIEVEMENTS } from "../../../data/app/achievements.ts";
import { useAchievementNotificationStore } from "../../../store/ui/useAchievementNotificationStore.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { useAuthStore } from "../../../store/auth/useAuthStore.ts";
import { t } from "../../../i18n/index.ts";
import { playAttack, playCard } from "../../../components/game/animations/director.ts";
import { mentions, writeLog, type ServerLogLine } from "../../../utils/serverLog.ts";

interface UseGameSocketsProps {
	roomId: string | undefined;
}

type AchievementNotificationPayload = {
	playerId: string | number;
	achievementId: string;
};

export function useGameSockets({ roomId }: UseGameSocketsProps) {
	const { parseAndNotify } = useGameEventParser();
	const { id: userId, isGuest } = useAuthStore();

	useEffect(() => {
		if (!roomId) return;

		const roomChannel = echo.join(`room.${roomId}`);

		roomChannel
			.here((users: any[]) => {
				logWithTime(
					`useGameSockets.ts::.here - Hay ${users.length} usuarios en la sala.`,
				);
			})
			.joining((user: any) => {
				logWithTime(
					`useGameSockets.ts::.joining - ${user.username} se ha conectado al socket.`,
				);
				// Sincronizar si vuelve alguien (reconexión rápida)
				const state = useGameStore.getState();
				if (!state.isConnecting && !state.gameOver) {
					requestSync();
				}
			})
			.leaving((user: any) => {
				const state = useGameStore.getState();
				if (state.gameOver) return;

				logWithTime(
					`useGameSockets.ts::.leaving - Socket cerrado para ${user.username} (ID: ${user.id}). Avisando al servidor INMEDIATAMENTE.`,
				);

				api
					.post(`/rooms/${roomId}/report-disconnect`, {
						disconnected_player_id: user.id,
						disconnected_player_name: user.username,
					})
					.catch(() => {});
			})
			.listen(".RoomStateUpdated", (data: any) => {
				const state = useGameStore.getState();

				// La administración ha cerrado la sala en plena partida
				if (data.room_closed) {
					useToastStore.getState().showToast(t("game:useGameSockets.laAdministracionHaCerradoEsta"), "warn");
					// Dar tiempo a leer el aviso antes de salir
					window.setTimeout(() => window.location.assign("/rooms"), 2500);
					return;
				}

				// Lógica de Logros
				if (
					Array.isArray(data.achievement_notifications) &&
					data.achievement_notifications.length > 0
				) {
					const me = state.gameData?.me as any;
					const myPlayerId = me?.playerId ?? me?.user_id ?? me?.id ?? null;
					const opponents = state.gameData?.game?.opponents ?? [];

					data.achievement_notifications.forEach(
						(notif: AchievementNotificationPayload) => {
							const achievementOwnerId = notif?.playerId;
							const achievementId = notif?.achievementId;

							if (!achievementId || achievementOwnerId == null) return;

							const isMe = String(myPlayerId) === String(achievementOwnerId);

							if (isMe) {
								// Llega justo antes que el final de la partida: que suene primero el final
								window.setTimeout(
									() =>
										useAchievementNotificationStore
											.getState()
											.addAchievementNotification(achievementId),
									1000,
								);
								useGameUIStore.getState().addMatchAchievement(achievementId);
							} else {
								const achievement = ACHIEVEMENTS.find(
									(a) => a.id === achievementId,
								);

								const opponent = opponents.find(
									(o: any) => String(o.id) === String(achievementOwnerId),
								);
								const write = () =>
									t("game:useGameSockets.haDesbloqueadoElLogro", {
										playerName: opponent?.name ?? t("game:useGameSockets.jugador", { achievementOwnerId }),
										achievementTitle: achievement?.title ?? achievementId,
									});

								const notifStore = useNotificationStore.getState();
								notifStore.addNotification({
									type: "achievement",
									message: write(),
									iconKey: "achievement",
								});
								notifStore.addLog(write, false);
							}
						},
					);
				}

				// Si el juego acabó, ignorar actualizaciones
				if (state.gameOver) return;

				// Lo que se ve en la mesa. Un ataque, cuando se sabe cómo acaba
				if (data.scene) playAttack(data.scene);
				else if (data.card_action) playCard(data.card_action.card_id, data.card_action.source, data.card_action.target);

				// 2. Notificaciones de uso de cartas
				if (data.card_action) {
					parseAndNotify(
						data.card_action.card_id,
						data.card_action.source,
						data.card_action.target,
					);
				} else if (data.log_lines) {
					const lines: ServerLogLine[] = data.log_lines;
					const myName = state.gameData?.me?.name;
					useNotificationStore.getState().addLog(() => writeLog(lines), !!myName && mentions(lines, myName));
				} else if (data.log_message) {
					// Texto ya escrito: el de depuración, o el de un servidor anterior a las claves
					const text: string = data.log_message;
					const myName = state.gameData?.me?.name;
					useNotificationStore.getState().addLog(() => text, !!myName && text.includes(myName));
				}

				// 2.5 Procesamiento Síncrono de la Carta Extra
				if (data.player_drew_extra_card) {
					const state = useGameStore.getState();
					const myPlayerId = state.gameData?.me?.id;
					const opponents = state.gameData?.game?.opponents ?? [];

					const luckPlayerId = data.player_drew_extra_card;
					const isMe = String(myPlayerId) === String(luckPlayerId);

					let playerName = t("game:useGameSockets.alguien");
					if (!isMe) {
						const opponent = opponents.find(
							(o: any) => String(o.id) === String(luckPlayerId),
						);
						if (opponent) playerName = opponent.name;
					}

					const message = isMe
						? t("game:useGameSockets.hasRobadoUnaCartaExtra")
						: t("game:useGameSockets.haRobadoUnaCartaExtra", { playerName });

					useNotificationStore.getState().addNotification({
						type: "luck",
						message,
						iconKey: "luck",
					});
				}

				// 3. Sincronización general
				if (!state.isConnecting) {
					onStateChanged(data.action_id);
				}
			});

		return () => {
			cancelSync();
			roomChannel.stopListening(".RoomStateUpdated");
			echo.leave(`room.${roomId}`);
		};
	}, [roomId]);

	// Suscripción al canal privado del usuario para recibir la nómina de la partida
	useEffect(() => {
		if (!userId || isGuest) return;

		const privateChannel = echo.private(`users.${userId}`);

		const handler = (data: { xp_summary: any; coin_summary?: any }) => {
			if (data?.xp_summary) {
				useGameStore.getState().setPayslip(data.xp_summary, data.coin_summary ?? null);
			}
		};
		privateChannel.listen(".GameFinalized", handler);

		return () => {
			// Sin cerrar el canal: por él llegan también los avisos del buzón (useInboxSocket)
			privateChannel.stopListening(".GameFinalized", handler);
		};
	}, [userId, isGuest]);
}

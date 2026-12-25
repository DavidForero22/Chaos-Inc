import { useNotificationStore } from "../../../store/ui/useNotificationStore";
import { useGameStore } from "../../../store/game/useGameStore";
import { useAuth } from "../../auth/useAuth";
import { CARD_NAMES } from "../../../data/game/cards";
import { CARD_NOTIFICATION_DICT } from "../../../data/game/cardNotifications";
import { t } from "../../../i18n";

export function useGameEventParser() {
	const { id: myId } = useAuth();

	const addNotification = useNotificationStore(
		(state) => state.addNotification,
	);
	const addLog = useNotificationStore((state) => state.addLog);

	const parseAndNotify = (
		cardId: number,
		sourceId: string,
		targetId?: string | null,
	) => {
		const state = useGameStore.getState();
		const me = state.gameData?.me;
		const opponents = state.gameData?.game?.opponents ?? [];

		const cardInfo = CARD_NOTIFICATION_DICT[cardId];
		if (!cardInfo) return;

		/**
		 * Resolver ID a Nombre
		 */
		const nameOf = (id: string | null | undefined) =>
			String(id) === String(myId) ? me?.name : opponents.find((o) => String(o.id) === String(id))?.name;

		const knownSource = nameOf(sourceId);
		const knownTarget = targetId ? nameOf(targetId) : undefined;

		/**
		 * Obtiene el objeto completo del target para comprobar su estado de muerte
		 */
		const targetObj = targetId
			? String(targetId) === String(myId)
				? me
				: opponents.find((o) => String(o.id) === String(targetId))
			: null;

		const isMeSource = String(sourceId) === String(myId);
		const isMeTarget = targetId ? String(targetId) === String(myId) : false;

		/**  Comprobar si este ataque concreto ha sido el causante de la muerte */
		const isLethal =
			targetObj?.is_dead && targetObj?.killer_name === knownSource;

		// Se escribe al mostrarlo, para que el registro cambie con el idioma
		const write = () => {
			const cardName = CARD_NAMES[cardId];
			const resolveName = (id: string | null | undefined, name?: string) =>
				!id ? t("game:useGameEventParser.alguien") : (name ?? t("game:useGameEventParser.jugador", { id }));
			const sourceName = resolveName(sourceId, knownSource);
			const targetName = resolveName(targetId, knownTarget);
			let message = "";

			switch (cardInfo.type) {
				case "attack":
					if (cardInfo.scope === "opponents") {
						message = isMeSource
							? t("game:useGameEventParser.hasUsado", { cardName })
							: t("game:useGameEventParser.teHaAtacadoCon", { sourceName, cardName });
					} else {
						if (isLethal) {
							// Si hay muerte
							if (isMeTarget) message = t("game:useGameEventParser.teHaEliminado", { sourceName });
							else if (isMeSource) message = t("game:useGameEventParser.hasEliminadoA", { targetName });
							else message = t("game:useGameEventParser.haEliminadoA", { sourceName, targetName });
						} else {
							// Si el ataque fue normal
							if (isMeTarget) message = t("game:useGameEventParser.teHaAtacado", { sourceName });
							else if (isMeSource) message = t("game:useGameEventParser.hasAtacadoA", { targetName });
							else message = t("game:useGameEventParser.atacoA", { sourceName, targetName });
						}
					}
					break;
	
				case "heal":
					if (cardInfo.scope === "all") {
						message = isMeSource
							? t("game:useGameEventParser.hasUsadoTodosSeCuran", { cardName })
							: t("game:useGameEventParser.usoTodosSeCuran", { sourceName, cardName });
					} else {
						// La única carta que cura a quien ya estaba fuera es la Resurrección
						const verb = cardId === 17 ? "revivido" : "curado";
						const who = isMeSource
							? targetId && !isMeTarget ? "tuAOtro" : "tuATi"
							: isMeTarget ? "otroATi" : targetId ? "otroAOtro" : "otroASi";
						message = t(`game:useGameEventParser.${verb}_${who}`, { sourceName, targetName });
					}
					break;
	
				case "perk":
					if (isMeSource) message = t("game:useGameEventParser.hasEquipado", { cardName });
					else message = t("game:useGameEventParser.equipo", { sourceName, cardName });
					break;
	
				case "default":
				default:
					if (cardInfo.scope === "all" || cardInfo.scope === "opponents") {
						message = isMeSource
							? t("game:useGameEventParser.hasUsado", { cardName })
							: t("game:useGameEventParser.uso", { sourceName, cardName });
					} else {
						if (isMeTarget)
							message = t("game:useGameEventParser.usoContraTi", { sourceName, cardName });
						else if (isMeSource)
							message = targetId
								? t("game:useGameEventParser.usasteEn", { cardName, targetName })
								: t("game:useGameEventParser.usaste", { cardName });
						else
							message = targetId
								? t("game:useGameEventParser.usoEn", { sourceName, cardName, targetName })
								: t("game:useGameEventParser.uso", { sourceName, cardName });
					}
					break;
			}

			return message;
		};

		addNotification({
			type: cardInfo.type,
			message: write(),
			iconKey: cardInfo.icon,
		});

		// Un ataque a todos te alcanza aunque no te nombre
		const hitsAll = cardInfo.type === "attack" && cardInfo.scope === "opponents";
		addLog(write, isMeSource || isMeTarget || hitsAll);
	};

	return { parseAndNotify };
}

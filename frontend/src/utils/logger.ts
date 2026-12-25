// src/utils/logger.ts
import { useRoomStore } from "../store/room/useRoomStore.ts";

type LogType = "info" | "warn" | "error";

/**
 * Muestra un mensaje en consola con un timestamp detallado [HH:mm:ss.SSS]
 * Solo se mostrará si la sala actual está marcada como debug.
 */
export const logWithTime = (
	message: string,
	data: any = null,
	type: LogType = "info",
	forceDebug: boolean = false,
) => {
	const room = useRoomStore.getState().room;

	//  Comprobar si es una sala de debug (manejamos posibles formatos de string/booleano)
	const isDebug = room?.is_debug;

	// No es juego debug y no se ha pedido explicitamente mostrar datos
	if (!isDebug && !forceDebug) {
		return;
	}

	// Fecha con formato
	const now = new Date();
	const time = now.toTimeString().split(" ")[0];
	const ms = String(now.getMilliseconds()).padStart(3, "0");

	const timestamp = `[${time}.${ms}]`;
	const fullMessage = `${timestamp} - ${message}`;

	switch (type) {
		case "warn":
			console.warn(...(data ? [fullMessage, data] : [fullMessage]));
			break;
		case "error":
			console.error(...(data ? [fullMessage, data] : [fullMessage]));
			break;
		case "info":
			console.info(...(data ? [fullMessage, data] : [fullMessage]));
			break;
		default:
			console.error("Estás usando un caso de log en logger.ts no válido.");
	}
};

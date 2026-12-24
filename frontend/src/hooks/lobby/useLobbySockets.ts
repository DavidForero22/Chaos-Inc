// src/hooks/useLobbySockets.ts
import { useEffect, useRef } from "react";
import { logWithTime } from "../../utils/logger";

interface UseLobbySocketProps {
	onRoomListUpdated: () => void;
}

export function useLobbySocket({ onRoomListUpdated }: UseLobbySocketProps) {
	// Guardar el callback en una ref para no tener que desuscribirnos y volver a suscribirnos cada vez que cambie la función
	const callbackRef = useRef(onRoomListUpdated);
	useEffect(() => {
		callbackRef.current = onRoomListUpdated;
	}, [onRoomListUpdated]);

	useEffect(() => {
		let left = false;
		let leave = () => {};

		// La conexión en directo se descarga aparte para no retrasar la lista de salas
		import("../../echo").then(({ default: echo }) => {
			if (left) return;

			const handler = () => {
				callbackRef.current();
			};
			const channel = echo.channel("lobby");
			channel.listen(".RoomListUpdated", handler);

			leave = () => {
				channel.stopListening(".RoomListUpdated", handler);
				echo.leaveChannel("lobby");
			};
		}).catch((error) => logWithTime("useLobbySockets.ts - No se pudo cargar la conexión en directo", error, "error"));

		return () => {
			left = true;
			leave();
		};
	}, []);
}

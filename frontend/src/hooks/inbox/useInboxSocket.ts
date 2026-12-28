// src/hooks/inbox/useInboxSocket.ts
// Los avisos personales, en toda la web: se escuchan mientras haya una sesión con cuenta.

import { useEffect } from "react";
import { afterIntro } from "../../intro/afterIntro";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useInboxStore } from "../../store/inbox/useInboxStore";
import type { InboxEvent } from "../../types/inbox";
import { logWithTime } from "../../utils/logger";

export function useInboxSocket() {
	const id = useAuthStore((s) => s.id);
	const hasAccount = useAuthStore((s) => !!s.user && !s.isGuest);

	useEffect(() => {
		if (!id || !hasAccount) return;

		let left = false;
		let leave = () => {};
		const { load, receive, clear } = useInboxStore.getState();

		const listen = async () => {
			// La primera página va antes: ni la petición ni la descarga la retrasan
			await afterIntro();
			if (left) return;
			await load();

			const { default: echo } = await import("../../echo");
			if (left) return;

			const channel = echo.private(`users.${id}`);
			channel.listen(".InboxChanged", (event: InboxEvent) => receive(event));

			// Lo que llegara con la conexión caída no se repite: al volver se pregunta
			const connection = echo.connector.pusher.connection;
			let wasConnected = connection.state === "connected";
			const onConnected = () => {
				if (wasConnected) void load(true);
				wasConnected = true;
			};
			connection.bind("connected", onConnected);

			leave = () => {
				connection.unbind("connected", onConnected);
				echo.leave(`users.${id}`);
			};
		};
		listen().catch((error) => logWithTime("useInboxSocket.ts - No se pudo cargar la conexión en directo", error, "error"));

		return () => {
			left = true;
			leave();
			clear();
		};
	}, [id, hasAccount]);
}

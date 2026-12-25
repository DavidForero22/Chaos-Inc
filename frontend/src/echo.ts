// src/echo.ts
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import type { ChannelAuthorizationCallback } from "pusher-js/types/src/core/auth/options";
import api from "./api/axios";
import { logWithTime } from "./utils/logger";

declare global {
	interface Window {
		Pusher: typeof Pusher;
		Echo: Echo<"reverb">;
	}
}

window.Pusher = Pusher;

const echoInstance = new Echo({
	broadcaster: "reverb",
	key: import.meta.env.VITE_REVERB_APP_KEY,
	wsHost: import.meta.env.VITE_REVERB_HOST,
	wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
	wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
	forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? "https") === "https",
	enabledTransports: ["ws", "wss"],

	// Usar URL relativa
	authorizer: (channel: any) => {
		return {
			authorize: (socketId: string, callback: ChannelAuthorizationCallback) => {
				api
					.post("/broadcasting/auth", {
						socket_id: socketId,
						channel_name: channel.name,
					})
					.then((response) => {
						callback(null, response.data);
					})
					.catch((error) => {
						logWithTime(
							"echo.ts - Error autorizando canal de Echo",
							error,
							"error",
						);
						callback(error, null);
					});
			},
		};
	},
});

window.Echo = echoInstance;

// Desconecta el socket cuando la página se oculta o se va a guardar en caché
window.addEventListener("pagehide", () => {
	if (echoInstance) {
		echoInstance.disconnect();
	}
});

// Reconecta el socket cuando la página se restaura desde la caché
window.addEventListener("pageshow", (event) => {
	if (event.persisted && echoInstance) {
		echoInstance.connect();
	}
});

export default echoInstance;

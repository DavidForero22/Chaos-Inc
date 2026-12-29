// src/api/axios.ts

import axios from "axios";

import { useAuthStore } from "../store/auth/useAuthStore.ts";
import { useLoadingStore } from "../store/ui/useLoadingStore.ts";
import { logWithTime } from "../utils/logger.ts";
import { useToastStore } from "../store/ui/useToastStore.ts";
import { pageEntered } from "../utils/pageEntrance.ts";
import { currentLanguage, t } from "../i18n/index.ts";

const sanitizeUrl = (url: string) => url.replace(/\/$/, "");

const baseURL = sanitizeUrl(
	import.meta.env.VITE_API_URL || "http://localhost:8000",
);

const api = axios.create({
	baseURL: `${baseURL}/api/v1`,
	withCredentials: true,
	withXSRFToken: true,
	headers: {
		Accept: "application/json",
		"Content-Type": "application/json",
	},
});

/**
 * Pide el token CSRF antes de autenticar
 */
export const getCsrfCookie = async () => {
	// La ruta de sanctum suele estar en la raíz de la API (fuera de v1), por eso usamos una URL absoluta
	await axios.get(`${baseURL}/sanctum/csrf-cookie`, {
		withCredentials: true,
		withXSRFToken: true,
	});
};

api.interceptors.request.use((config) => {
	if (!(config as any).hideLoader) {
		useLoadingStore.getState().startLoading();
	}

	// Los mensajes del servidor llegan en el idioma de la web
	config.headers["Accept-Language"] = currentLanguage();

	const gameToken = localStorage.getItem("game_token");
	if (gameToken) {
		config.headers["X-Game-Token"] = gameToken;
	}

	return config;
});

api.interceptors.response.use(
	(response) => {
		// Apagar el loader solo si NO estaba oculto
		if (!(response.config as any).hideLoader) {
			useLoadingStore.getState().stopLoading();
		}
		return response;
	},
	(error) => {
		// Apagar el loader si falla, igual respetando el hideLoader
		if (error.config && !(error.config as any).hideLoader) {
			useLoadingStore.getState().stopLoading();
		}

		const status = error.response?.status;
		const url = error.config?.url ?? "";

		// Los textos genéricos de Laravel vienen en inglés: sin ellos se usa el aviso de cada pantalla
		const loginLocked = error.response?.data?.errorType === "LOGIN_LOCKED"; // Ya dice cuánto hay que esperar
		if (status === 429 && !loginLocked) error.response.data = { message: t("common:axios.demasiadosIntentosEsperaUn") };
		else if (status >= 500 && error.response.data?.message === "Server Error") delete error.response.data.message;

		const errorType = error.response?.data?.errorType;

		// ─── CUENTA SUSPENDIDA: el servidor ya ha cerrado la sesión ───
		if (status === 403 && errorType === "ACCOUNT_SUSPENDED") {
			localStorage.removeItem("game_token");
			useAuthStore.getState().logout();
			useToastStore
				.getState()
				.showToast(error.response?.data?.message ?? t("common:axios.tuCuentaEstaSuspendida"), "danger");
			return Promise.reject(error);
		}

		// ─── MANTENIMIENTO: mostrar la franja al momento ───
		if (status === 503 && errorType === "MAINTENANCE") {
			import("../store/ui/useAnnouncementStore.ts").then(({ useAnnouncementStore }) =>
				useAnnouncementStore.getState().setMaintenance(error.response?.data?.message ?? null),
			);
			return Promise.reject(error);
		}

		// ─── MANEJO DE RATE LIMIT (TOO MANY REQUESTS) ───
		if (status === 429) {
			logWithTime(
				"axios.ts - [Rate Limit] Se ha superado el límite de peticiones (Error 429).",
				error.response,
				"warn",
			);
			if (!(error.config as any)?.quietRateLimit && !loginLocked) {
				useToastStore.getState().showToast(t("common:axios.vasMuyRapidoEsperaUnMomento"), "warn");
			}
			return Promise.reject(error);
		}

		// 419 Page Expired (CSRF Mismatch): Significa que la cookie caducó o el servidor se reinició
		// Tratar igual que un 401 (Unauthorized)
		if (status === 401 || status === 419) {
			const isAuthRoute =
				url.includes("/login") ||
				url.includes("/register") ||
				url.includes("/guest");

			if (!isAuthRoute) {
				// Si es un error de sala, solo borrar el game_token
				if (
					url.includes("/sync") ||
					url.includes("/leave") ||
					url.includes("/report-disconnect") ||
					url.includes("/join") ||
					url.includes("/broadcasting/auth")
				) {
					localStorage.removeItem("game_token");
					logWithTime(
						"axios.ts - [Sala] Sesión de juego caducada. Limpiando game_token...",
						null,
						"warn",
					);
					return Promise.resolve({ data: null });
				}

				logWithTime(
					"axios.ts -  [Auth] Sesión caducada o CSRF inválido. Limpiando sesión local...",
					null,
					"warn",
				);

				localStorage.removeItem("game_token");
				useAuthStore.getState().logout();

				// if (window.location.pathname !== "/") {
				//  window.location.href = "/";
				// }

				return Promise.resolve({ data: null });
			}
		}

		// Error general
		logWithTime("axios.ts - Error en la API", error.response, "error");

		return Promise.reject(error);
	},
);

// ─── CAMBIO DE PÁGINA: los datos se entregan cuando la página ya está colocada ───
// La petición sale en cuanto se pide; solo se retiene la respuesta, y solo en lecturas.
api.interceptors.response.use(
	async (response) => {
		if (response?.config?.method === "get") await pageEntered();
		return response;
	},
	async (error) => {
		if (error.config?.method === "get") await pageEntered();
		throw error;
	},
);

export default api;

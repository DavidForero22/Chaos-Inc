// src/store/inbox/useInboxStore.ts
// El buzón: invitaciones a salas y solicitudes de amistad, y las tarjetas que avisan de las nuevas.

import { create } from "zustand";
import api from "../../api/axios";
import type { InboxEvent, RoomInvite } from "../../types/inbox";
import type { FriendRequest } from "../../types/user";
import { useRoomStore } from "../room/useRoomStore";
import { announceAchievements } from "../ui/useAchievementNotificationStore";
import { useToastStore } from "../ui/useToastStore";
import { t } from "../../i18n";

export type InboxCard = { key: string } & ({ kind: "invite"; invite: RoomInvite } | { kind: "friend"; request: FriendRequest });

/** Tarjetas en cola: si llegan más de golpe, van directas al buzón */
const MAX_CARDS = 3;

const inviteCard = (invite: RoomInvite): InboxCard => ({ key: `sala-${invite.room_id}-${invite.at}`, kind: "invite", invite });
const requestCard = (request: FriendRequest): InboxCard => ({ key: `amistad-${request.id}`, kind: "friend", request });

interface InboxState {
	invites: RoomInvite[];
	requests: FriendRequest[];
	/** Puede haber más de las que se cargan */
	requestCount: number;
	/** Solo se ve la primera */
	cards: InboxCard[];
	/** Quien ha dicho «Ahora no» a una sala, como «sala:persona» */
	declined: string[];

	/** Con `announce`, lo que no estuviera ya sale en tarjeta: llegó mientras no había conexión */
	load: (announce?: boolean) => Promise<void>;
	receive: (event: InboxEvent) => void;
	/** Quita la tarjeta; lo que avisaba sigue en el buzón */
	dropCard: (key: string) => void;
	/** Entra en la sala sin clave. Devuelve si se ha podido */
	enter: (roomId: string) => Promise<boolean>;
	decline: (roomId: string) => Promise<void>;
	accept: (userId: number) => Promise<void>;
	reject: (userId: number) => Promise<void>;
	forgetRequest: (userId: number) => void;
	clear: () => void;
}

const showError = (error: any, fallback: string) =>
	useToastStore.getState().showToast(error?.response?.data?.error || error?.response?.data?.message || fallback, "danger");

const EMPTY = { invites: [], requests: [], requestCount: 0, cards: [], declined: [] };

export const useInboxStore = create<InboxState>((set, get) => {
	const queue = (cards: InboxCard[], added: InboxCard[]) =>
		[...cards, ...added.filter((card) => !cards.some(({ key }) => key === card.key))].slice(0, MAX_CARDS);

	const forgetInvite = (roomId: string) =>
		set((state) => ({
			invites: state.invites.filter((invite) => invite.room_id !== roomId),
			cards: state.cards.filter((card) => card.kind !== "invite" || card.invite.room_id !== roomId),
		}));

	return {
		...EMPTY,

		load: async (announce = false) => {
			try {
				const { data } = await api.get("/me/inbox", { hideLoader: true, quietRateLimit: true } as any);
				if (!data) return;

				const { invites, requests, request_count: requestCount } = data;
				const known = new Set([...get().invites.map(inviteCard), ...get().requests.map(requestCard)].map(({ key }) => key));
				const all: InboxCard[] = [...invites.map(inviteCard), ...requests.map(requestCard)];

				set((state) => {
					// Las que ya no valen tampoco se quedan esperando su turno
					const cards = state.cards.filter((card) => all.some(({ key }) => key === card.key));
					return { invites, requests, requestCount, cards: announce ? queue(cards, all.filter(({ key }) => !known.has(key))) : cards };
				});
			} catch {
				// Sin buzón se puede seguir: se vuelve a pedir al abrirlo
			}
		},

		receive: (event) => {
			switch (event.type) {
				case "invite":
					set((state) => ({
						invites: [event.data, ...state.invites.filter((invite) => invite.room_id !== event.data.room_id)],
						cards: queue(state.cards, [inviteCard(event.data)]),
					}));
					break;
				case "invite_closed":
					forgetInvite(event.data.room_id);
					break;
				case "invite_declined":
					set((state) => ({ declined: [...state.declined, `${event.data.room_id}:${event.data.user_id}`] }));
					useToastStore.getState().showToast(t("common:inbox.ahoraNoPuede", { name: event.data.name }), "info");
					break;
				case "friend_request":
					if (get().requests.some((request) => request.id === event.data.id)) return;
					set((state) => ({
						requests: [event.data, ...state.requests],
						requestCount: state.requestCount + 1,
						cards: queue(state.cards, [requestCard(event.data)]),
					}));
					break;
				case "friend_request_closed":
					get().forgetRequest(event.data.user_id);
			}
		},

		dropCard: (key) => set((state) => ({ cards: state.cards.filter((card) => card.key !== key) })),

		enter: async (roomId) => {
			try {
				const { data } = await api.post(`/rooms/${encodeURIComponent(roomId)}/join`, {});
				if (!data?.game_token) return false;

				localStorage.setItem("game_token", data.game_token);
				useRoomStore.getState().setRoomId(roomId);
				// Con el token puesto, la sesión de la sala pide los datos en cuanto cambia el id
				useRoomStore.setState({ hasToken: true, room: null, isJoining: false, needsPassword: false, passwordError: "" });
				forgetInvite(roomId);
				return true;
			} catch (error) {
				showError(error, t("common:inbox.noHemosPodidoEntrar"));
				void get().load();
				return false;
			}
		},

		decline: async (roomId) => {
			forgetInvite(roomId);
			try {
				await api.post(`/me/invites/${encodeURIComponent(roomId)}/decline`, {}, { hideLoader: true } as any);
			} catch (error) {
				showError(error, t("common:inbox.noHemosPodidoResponder"));
				void get().load();
			}
		},

		accept: async (userId) => {
			const name = get().requests.find(({ user }) => user.id === userId)?.user.username ?? "";
			get().forgetRequest(userId);
			try {
				const { data } = await api.post(`/friends/${userId}/accept`, {}, { hideLoader: true } as any);
				useToastStore.getState().showToast(t("common:inbox.yaSoisAmigos", { name }), "success");
				announceAchievements(data?.newAchievements);
			} catch (error) {
				showError(error, t("common:inbox.noHemosPodidoResponder"));
				void get().load();
			}
		},

		reject: async (userId) => {
			get().forgetRequest(userId);
			try {
				await api.post(`/friends/${userId}/reject`, {}, { hideLoader: true } as any);
			} catch (error) {
				showError(error, t("common:inbox.noHemosPodidoResponder"));
				void get().load();
			}
		},

		forgetRequest: (userId) =>
			set((state) => {
				const requests = state.requests.filter(({ user }) => user.id !== userId);
				return {
					requests,
					requestCount: state.requestCount - (state.requests.length - requests.length),
					cards: state.cards.filter((card) => card.kind !== "friend" || card.request.user.id !== userId),
				};
			}),

		clear: () => set(EMPTY),
	};
});

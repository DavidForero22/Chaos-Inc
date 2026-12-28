// src/types/inbox.ts
// Lo que llega al buzón y las invitaciones de una sala

import type { CharacterLook } from "../components/character/pieces";
import type { FriendRequest } from "./user";

/** Una invitación que has recibido */
export interface RoomInvite {
	room_id: string;
	room_name: string;
	players: number;
	max_players: number;
	is_full: boolean;
	from: { id: string; name: string; look: CharacterLook };
	/** Segundos desde 1970 */
	at: number;
}

/** Una invitación de tu sala que nadie ha contestado todavía */
export interface PendingInvite {
	id: string;
	name: string;
	look: CharacterLook;
	from_id: string;
	from_name: string | null;
}

/** Un amigo en la lista para invitar */
export interface InvitableFriend {
	id: string;
	name: string;
	look: CharacterLook;
	status: "online" | "in_room" | "playing" | "offline" | "here";
	invited: boolean;
}

export type InboxEvent =
	| { type: "invite"; data: RoomInvite }
	| { type: "invite_closed"; data: { room_id: string } }
	| { type: "invite_declined"; data: { room_id: string; user_id: string; name: string } }
	| { type: "friend_request"; data: FriendRequest }
	| { type: "friend_request_closed"; data: { user_id: number } };

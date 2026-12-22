// src/components/admin/control/context.ts
import { createContext, useContext } from "react";

export type SectionId =
	| "overview"
	| "analytics"
	| "games"
	| "content"
	| "users"
	| "live"
	| "moderation"
	| "announcements"
	| "log"
	| "system";

interface ControlRoomContext {
	/** Abre el expediente de un usuario */
	openDossier: (userId: number) => void;
	/** Salta a otro apartado */
	goTo: (section: SectionId) => void;
	/** Vuelve a pedir los contadores del índice (tras moderar, etc.) */
	refreshBadges: () => void;
	/** Avisa de que algo ha cambiado (para que los listados se recarguen) */
	changed: () => void;
	/** Sube cada vez que se llama a `changed` */
	version: number;
}

export const ControlRoomCtx = createContext<ControlRoomContext>({
	openDossier: () => {},
	goTo: () => {},
	refreshBadges: () => {},
	changed: () => {},
	version: 0,
});

export const useControlRoom = () => useContext(ControlRoomCtx);

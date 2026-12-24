// src/components/game/overlays/debug/DebugTools.tsx
// Botón y panel de las herramientas de pruebas. Solo en salas de pruebas y para administradores.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaBug } from "react-icons/fa";
import { useAuthStore } from "../../../../store/auth/useAuthStore.ts";
import { useGameStore } from "../../../../store/game/useGameStore.ts";
import { useRoomStore } from "../../../../store/room/useRoomStore.ts";
import { useDebug } from "../../../../hooks/game/utils/useDebug.ts";
import { DebugPanel } from "./DebugPanel.tsx";

export function DebugTools({ roomId }: { roomId: string }) {
	const isDebug = useRoomStore((state) => state.room?.is_debug);
	// El servidor solo acepta estas herramientas de un administrador
	const isAdmin = useAuthStore((state) => state.role === "admin");

	return isDebug && isAdmin ? <Tools roomId={roomId} /> : null;
}

function Tools({ roomId }: { roomId: string }) {
	const [wantsOpen, setWantsOpen] = useState(false);
	const gameData = useGameStore((state) => state.gameData);
	// Con la partida terminada ya no hay nada que cambiar
	const isOpen = useGameStore((state) => !state.gameOver) && wantsOpen;
	const debug = useDebug(roomId);
	const { loadCatalog } = debug;

	const buttonRef = useRef<HTMLButtonElement>(null);
	const closeRef = useRef<HTMLButtonElement>(null);

	// La mesa y sus ventanas dejan el hueco del panel (ver --panel en index.css)
	useEffect(() => {
		document.documentElement.toggleAttribute("data-pruebas", isOpen);
		return () => document.documentElement.removeAttribute("data-pruebas");
	}, [isOpen]);

	useEffect(() => {
		if (isOpen) closeRef.current?.focus();
	}, [isOpen]);

	// Antes de abrir: si las cartas llegaran a mitad de la entrada, la animación daría un tirón
	useEffect(() => {
		void loadCatalog();
	}, [loadCatalog]);

	const close = () => {
		setWantsOpen(false);
		buttonRef.current?.focus();
	};

	return (
		<>
			<button
				ref={buttonRef}
				type="button"
				onClick={() => (isOpen ? close() : setWantsOpen(true))}
				title="Herramientas de pruebas"
				aria-label="Herramientas de pruebas"
				aria-controls="panel-pruebas"
				aria-expanded={isOpen}
			>
				<FaBug className="w-5 h-5" aria-hidden="true" />
			</button>
			{gameData && createPortal(<DebugPanel data={gameData} debug={debug} open={isOpen} onClose={close} closeRef={closeRef} />, document.body)}
		</>
	);
}

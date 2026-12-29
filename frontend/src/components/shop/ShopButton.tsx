// src/components/shop/ShopButton.tsx
// Abre la tienda. Se descarga solo cuando hace falta.

import { lazy, Suspense, useState, type ReactNode } from "react";
import { withTexts } from "../../i18n";
import type { CharacterLook, Piece } from "../character/pieces";

const ShopWindow = lazy(withTexts("play", () => import("./ShopWindow")));

interface ShopButtonProps {
	className?: string;
	/** El personaje que se prueba las piezas */
	look: CharacterLook | null | undefined;
	/** La pieza con la que se abre */
	start?: { piece: Piece; value: string };
	onWear: (piece: Piece, value: string) => void | Promise<void>;
	/** Las piezas que ya se tienen, tras cada compra */
	onUnlock?: (unlocked: string[]) => void;
	onToggle?: (isOpen: boolean) => void;
	children: ReactNode;
}

export function ShopButton({ className, look, start, onWear, onUnlock, onToggle, children }: ShopButtonProps) {
	const [open, setOpen] = useState(false);
	const toggle = (isOpen: boolean) => {
		setOpen(isOpen);
		onToggle?.(isOpen);
	};

	return (
		<>
			<button type="button" className={className} aria-haspopup="dialog" onClick={() => toggle(true)}>
				{children}
			</button>
			{open && (
				<Suspense fallback={null}>
					<ShopWindow look={look} start={start} onWear={onWear} onUnlock={onUnlock} onClose={() => toggle(false)} />
				</Suspense>
			)}
		</>
	);
}

// src/components/character/EditCharacterButton.tsx
// Abre el Probador. El editor se descarga solo cuando hace falta.

import { lazy, Suspense, useState, type ReactNode } from "react";

const CharacterEditor = lazy(() => import("./CharacterEditor"));

interface EditCharacterButtonProps {
	className?: string;
	label?: string;
	children: ReactNode;
}

export function EditCharacterButton({ className, label, children }: EditCharacterButtonProps) {
	const [open, setOpen] = useState(false);

	return (
		<>
			<button type="button" className={className} aria-label={label} title={label} onClick={() => setOpen(true)}>
				{children}
			</button>
			{open && (
				<Suspense fallback={null}>
					<CharacterEditor onClose={() => setOpen(false)} />
				</Suspense>
			)}
		</>
	);
}

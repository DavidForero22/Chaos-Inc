// src/components/game/character/parts.tsx
// Piezas de los personajes, dibujadas a tinta. La cabeza va en una caja de 100 × 115
// y la ropa en la figura completa de 200 × 200. Cada pieza hereda el trazo negro del <svg>.

import type { ReactNode } from "react";

export const INK = "#12100f";
const PAPER = "#fbf6e6";

/** Contorno de la cabeza, dónde van las orejas y cuánto se ensancha el pelo */
export const HEADS = {
	square: { d: "M20 26 26 98 44 109 66 108 80 92 82 26 50 16z", ears: [20, 81], wide: 1 },
	long: { d: "M26 22 28 92 43 113 60 113 73 92 76 22 50 12z", ears: [27, 75], wide: 0.84 },
	wide: { d: "M13 34 16 88 34 108 68 108 86 86 88 34 50 17z", ears: [14, 87], wide: 1.18 },
	pear: { d: "M25 24 14 84 27 107 74 107 87 84 77 24 50 14z", ears: [20, 81], wide: 0.92 },
	chin: { d: "M20 24 24 78 42 113 61 113 78 78 81 24 50 14z", ears: [21, 80], wide: 1 },
} as const;

export const HAIR = {
	none: null,
	short: <path d="M16 46 14 18 34 4 70 6 88 20 86 50 76 28 50 22 26 30z" />,
	spiky: <path d="M18 34 22 12 40 14 46 0 58 12 76 4 82 34 60 24 40 28z" />,
	long: <path d="M8 94 12 30 30 8 72 8 90 32 94 94 80 90 78 34 50 26 24 36 22 92z" />,
	side: <path d="M19 38 22 20 48 8 80 18 84 40 70 26 34 28z" />,
	bowl: <path d="M12 40 18 14 50 2 84 14 90 42 80 40 74 24 26 24 22 42z" />,
	fringe: <path d="M10 82 13 22 34 4 68 4 88 22 91 82 80 76 80 40 66 44 52 39 38 44 22 40 22 76z" />,
	quiff: <path d="M18 44 16 20 24-2 58-6 94 0 80 14 84 42 76 26 28 26z" />,
	bun: (
		<>
			<path d="M38-2a12 11 0 1 1 24 0a12 11 0 1 1-24 0z" />
			<path d="M17 46 20 20 38 9 64 9 82 22 85 46 72 24 30 25z" />
		</>
	),
	curly: (
		<path d="M14 50a11 11 0 0 1-3-19a11 11 0 0 1 9-18a13 13 0 0 1 20-9a13 13 0 0 1 22-1a13 13 0 0 1 19 10a11 11 0 0 1 9 18a11 11 0 0 1-4 19L78 32 62 25 50 29 38 25 24 33z" />
	),
	bald: (
		<>
			<path d="M17 64 9 46 14 28 24 24 22 60zM85 64 92 46 88 28 78 24 80 60z" />
			<path d="M46 16q-4-12 5-15M55 16q7-9 2-17" fill="none" strokeWidth="3" />
		</>
	),
} satisfies Record<string, ReactNode>;

const eye = (x: number, y: number, r: number, px = 0) => (
	<>
		<circle cx={x} cy={y} r={r} fill="#fff" strokeWidth="3.5" />
		<circle cx={x + px} cy={y + 1} r="3" fill={INK} stroke="none" />
	</>
);

export const EYES = {
	bulging: (
		<>
			{eye(37, 53, 10, 2)}
			{eye(65, 52, 9, -2)}
		</>
	),
	uneven: (
		<>
			{eye(36, 53, 12, 3)}
			{eye(65, 53, 6.5)}
		</>
	),
	tired: (
		<>
			{eye(36, 55, 9)}
			{eye(65, 55, 9)}
			<path d="M26 53h20M55 53h20M29 68q7 4 14 0M58 68q7 4 14 0" fill="none" strokeWidth="3.5" />
		</>
	),
	squint: (
		<>
			<path d="M25 55q12-10 23 0q-12 7-23 0zM54 55q12-10 23 0q-12 7-23 0z" fill="#fff" strokeWidth="3.5" />
			<path d="M37 51v7M65 51v7" fill="none" strokeWidth="4" />
		</>
	),
} satisfies Record<string, ReactNode>;

/** Ojos que mandan sobre los del personaje según cómo le vaya */
export const MOOD_EYES = {
	fired: <path d="M29 46l15 13m0-13L29 59M58 46l15 13m0-13L58 59" fill="none" strokeWidth="5" />,
	away: <path d="M27 54q9 6 19 0M56 54q9 6 19 0" fill="none" strokeWidth="4.5" />,
};

export const BROWS = {
	none: null,
	flat: <path d="M25 38h22M56 38h22" />,
	tilted: <path d="M24 40 46 36M56 45 79 36" />,
	angry: <path d="M24 34 48 43M80 34 56 43" />,
	worried: <path d="M24 42 46 34M79 42 57 34" />,
} satisfies Record<string, ReactNode>;

export const NOSES = {
	hook: <path d="M52 56 45 73l11 2" />,
	round: <path d="M46 62q-9 14 5 15q15 0 7-14" />,
	long: <path d="M51 54 43 79l15-1" />,
	flat: <path d="M42 71l7 5 9-5" />,
} satisfies Record<string, ReactNode>;

const teeth = (
	<>
		<path d="M34 84 68 81 66 95 38 96z" fill="#fff" />
		<path d="M43 84v11M51 83v12M59 82v13M36 90h30" fill="none" strokeWidth="2.5" />
	</>
);

export const MOUTHS = {
	teeth,
	gap: (
		<>
			{teeth}
			<path d="M43 83.500h8v6h-8z" fill={INK} strokeWidth="1" />
		</>
	),
	smile: (
		<>
			<path d="M31 82q19 9 39-1q-3 18-19 18q-16 0-20-17z" fill="#fff" />
			<path d="M42 86v10M51 87v12M61 85v10" fill="none" strokeWidth="2.5" />
		</>
	),
	serious: <path d="M36 90 66 89" fill="none" />,
	crooked: <path d="M34 93q16-11 35-3" fill="none" />,
} satisfies Record<string, ReactNode>;

/** Color del pelo salvo la barba de tres días, que son puntos de tinta */
export const FACIAL = {
	none: null,
	moustache: <path d="M28 84q9-13 22-6q14-7 22 5q-11 1-22-1q-11 3-22 2z" />,
	beard: <path d="M18 66 26 98 44 109 66 108 80 92 84 66 72 78 50 74 30 78z" />,
	goatee: <path d="M42 100h18l-6 16h-6z" />,
	stubble: (
		<g fill={INK} stroke="none">
			{[[30, 78], [28, 88], [36, 101], [46, 104], [56, 104], [66, 100], [74, 88], [73, 77], [50, 79]].map(([x, y]) => (
				<circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />
			))}
		</g>
	),
} satisfies Record<string, ReactNode>;

export const GLASSES = {
	none: null,
	square: <path d="M24 42h25v22H24zM53 42h25v22H53zM49 50h4" fill="none" strokeWidth="5" />,
	round: <path d="M23 53a13 13 0 1 1 26 0a13 13 0 1 1-26 0zM53 53a13 13 0 1 1 26 0a13 13 0 1 1-26 0zM49 51h4" fill="none" strokeWidth="4.5" />,
	shades: (
		<>
			<path d="M20 44h62l-3 17H56l-4-11h-3l-4 11H24z" fill={INK} />
			<path d="M29 49l7 7M62 49l7 7" stroke={PAPER} strokeWidth="2.5" fill="none" />
		</>
	),
} satisfies Record<string, ReactNode>;

const SHOULDERS = "M10 200 18 128 62 106H138L182 128 192 200z";

type Outfit = (color: string, accent: string) => ReactNode;

export const OUTFITS = {
	suit: (color, accent) => (
		<>
			<path d={SHOULDERS} fill={color} />
			<path d="M74 105 100 162 128 105z" fill={PAPER} strokeWidth="5" />
			<path d="M94 116h13l7 52-13 14-13-14z" fill={accent} strokeWidth="4" />
			<path d="M70 106 58 140l22 4 20 40M131 106l12 34-22 4-20 40" fill="none" strokeWidth="5" />
		</>
	),
	shirt: (color, accent) => (
		<>
			<path d={SHOULDERS} fill={color} />
			<path d="M76 104 100 128 82 144zM125 104 100 128l19 16z" fill={color} strokeWidth="5" />
			<path d="M94 126h13l6 74H88z" fill={accent} strokeWidth="4" />
		</>
	),
	vest: (color, accent) => (
		<>
			<path d={SHOULDERS} fill={PAPER} />
			<path d="M50 111 68 106 100 158 134 106 152 111 158 200H44z" fill={color} strokeWidth="5" />
			<path d="M94 112h13l5 34-12 14-11-14z" fill={accent} strokeWidth="4" />
		</>
	),
	turtleneck: (color, accent) => (
		<>
			<path d={SHOULDERS} fill={color} />
			<path d="M72 98h58l5 26q-34 12-68 0z" fill={accent} strokeWidth="5" />
			<path d="M88 104v20M101 105v22M115 104v20" fill="none" strokeWidth="3" />
		</>
	),
	hoodie: (color, accent) => (
		<>
			<path d={SHOULDERS} fill={color} />
			<path d="M58 108q42 44 86 0l8 14q-50 52-102 0z" fill={color} strokeWidth="5" />
			<path d="M88 146v30M114 146v26" stroke={accent} fill="none" strokeWidth="5" />
		</>
	),
} satisfies Record<string, Outfit>;

export const EXTRAS = {
	none: null,
	earring: <circle cx="11" cy="74" r="4.5" fill="#ffd935" strokeWidth="3" />,
	pen: <path d="M84 34 100 58l-5 3-16-24z" fill="#2458d6" strokeWidth="3" />,
	headset: (
		<>
			<path d="M13 52Q12 4 50 3Q90 4 88 52" fill="none" strokeWidth="6" />
			<path d="M6 48h13v24H6zM82 48h13v24H82z" fill="#c8281f" />
			<path d="M12 72q2 22 24 21" fill="none" />
		</>
	),
	note: (
		<>
			<path d="M36 12 64 9l3 23-28 4z" fill="#ffe777" strokeWidth="3" />
			<path d="M42 19l17-2M43 26l13-2" fill="none" strokeWidth="2.5" />
		</>
	),
} satisfies Record<string, ReactNode>;

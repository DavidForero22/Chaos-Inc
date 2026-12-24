// src/components/ui/Logo.tsx
// La C con mecha, el icono de la web (el mismo dibujo que public/favicon.svg).
// Siempre acompaña a un texto, así que es decorativa para los lectores de pantalla.

import type { ReactNode, SVGProps } from "react";
import { LETTER, SHORT_FUSE, SPARK } from "./logoPaths.ts";
import styles from "./Logo.module.css";

const INK = "#14100f";
const FUSE = "M42 17C42 2 58-4 72 4S98 22 108 6";

const EXPLOSION = "M71.5 43.3L57.2 49.7L61.5 64.7L46.0 62.4L41.5 77.4L29.8 67.0L17.9 77.2L13.6 62.1L-1.9 64.3L2.6 49.3L-11.6 42.7L0.3 32.5L-8.1 19.3L7.5 17.2L7.5 1.5L21.8 8.2L30.3 -5.0L38.7 8.3L53.0 1.8L52.8 17.5L68.3 19.8L59.7 32.9z";
const EXPLOSION_CORE = "M60.4 49.9L48.6 52.2L48.6 64.2L37.4 59.8L30.9 70.0L23.9 60.2L13.0 65.3L12.3 53.2L0.4 51.6L6.4 41.1L-2.8 33.2L7.9 27.7L4.5 16.1L16.5 17.2L19.8 5.6L29.3 13.0L38.4 5.1L42.4 16.4L54.3 14.7L51.5 26.4L62.5 31.4L53.8 39.7z";
const SHARDS = "M62 6l7-4 1 8zM-8 12l-3-7 8 1zM66 56l7 2-5 6z";
const SMOKE = "M42 3q-8-6 0-12t0-13";

function Drawing({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
	return (
		<svg aria-hidden="true" stroke={INK} strokeLinejoin="round" strokeLinecap="round" {...props}>
			{children}
		</svg>
	);
}

function Letter({ fill = "#fffdf4" }: { fill?: string }) {
	return (
		<>
			<path d={LETTER} fill={INK} strokeWidth="8" transform="translate(1 1.5)" />
			<path d={LETTER} fill={fill} strokeWidth="3" />
		</>
	);
}

/** La C suelta, sin fondo: para tamaños pequeños junto a un texto */
export function LogoMark(props: SVGProps<SVGSVGElement>) {
	return (
		<Drawing viewBox="2 0 62 66" {...props}>
			<Letter />
			<path d={SHORT_FUSE} fill="none" strokeWidth="4.5" />
			<path d={SPARK} fill="#ff7a1c" strokeWidth="2.5" />
		</Drawing>
	);
}

/** Pantallas de carga: la mecha se va consumiendo */
export function LogoLoader() {
	return (
		<Drawing viewBox="0 -14 124 82" className={styles.loader}>
			<path d={FUSE} pathLength="100" fill="none" strokeWidth="7" className={styles.fuse} />
			<path d={FUSE} pathLength="100" fill="none" stroke="#d9b27a" strokeWidth="2.6" className={styles.fuse} />
			<Letter />
			<g className={styles.spark}>
				<g className={styles.sparkSpin}>
					<path d="M12.0 0.0L5.0 2.4L7.5 9.4L1.2 5.4L-2.7 11.7L-3.4 4.3L-10.8 5.2L-5.5 0.0L-10.8 -5.2L-3.4 -4.3L-2.7 -11.7L1.2 -5.4L7.5 -9.4L5.0 -2.4z" fill="#ff7a1c" strokeWidth="2.5" />
					<path d="M6.0 0.0L2.7 1.3L3.7 4.7L0.7 2.9L-1.3 5.8L-1.9 2.3L-5.4 2.6L-3.0 0.0L-5.4 -2.6L-1.9 -2.3L-1.3 -5.8L0.7 -2.9L3.7 -4.7L2.7 -1.3z" fill="#ffe36b" stroke="none" />
				</g>
			</g>
		</Drawing>
	);
}

/** Páginas de error: la C ya ha explotado */
export function LogoExploded({ className }: { className?: string }) {
	return (
		<Drawing viewBox="-16 -26 94 110" className={className}>
			<path d={EXPLOSION} fill="#ff7a1c" strokeWidth="3" />
			<path d={EXPLOSION_CORE} fill="#ffdf4a" stroke="none" />
			<g transform="rotate(-9 30 36)">
				<Letter fill="#4a4643" />
				{/* Grietas, brillo y lo que queda de la mecha */}
				<path d="M12 31l7 4-5 5 8 5M29 14l-2 6 6 4" fill="none" strokeWidth="2.5" />
				<path d="M15 26q3-7 10-8" fill="none" stroke="#8b8580" strokeWidth="3" />
				<path d="M42 16q-2-5 1-8" fill="none" strokeWidth="5" />
			</g>
			<path d={SMOKE} fill="none" stroke="#fffdf4" strokeWidth="7" />
			<path d={SMOKE} fill="none" stroke="#6d6863" strokeWidth="3.5" />
			<path d={SHARDS} fill="#4a4643" strokeWidth="2.5" />
		</Drawing>
	);
}

// src/components/ui/Skeleton/Skeleton.tsx
// Esqueletos de carga con el aspecto del archivo: bloques de papel con un
// brillo que pasa por encima. Sustituyen a los spinners y a la pantalla de
// "Cargando..." en los apartados de la web (no en la partida).

import type { CSSProperties, ReactNode } from "react";
import styles from "./Skeleton.module.css";
import { t } from "../../../i18n";

type Size = number | string;

const px = (v?: Size) => (typeof v === "number" ? `${v}px` : v);

/** Bloque básico */
export function Skel({
	w = "100%",
	h = 14,
	round = false,
	className = "",
	style,
}: {
	w?: Size;
	h?: Size;
	round?: boolean;
	className?: string;
	style?: CSSProperties;
}) {
	return (
		<span
			aria-hidden="true"
			className={`${styles.skel} ${round ? styles.round : ""} ${className}`}
			style={{ width: px(w), height: px(h), ...style }}
		/>
	);
}

/** Contenedor accesible: anuncia la carga una sola vez a los lectores */
export function SkeletonRegion({
	label,
	children,
	className = "",
}: {
	label: string;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={`${styles.region} ${className}`}
			role="status"
			aria-busy="true"
			aria-live="polite"
		>
			<span className="sr-only">{label}</span>
			{children}
		</div>
	);
}

/** Filas de una lista o tabla, con avatar opcional */
export function SkeletonRows({
	rows = 6,
	avatar = false,
	cols = 3,
}: {
	rows?: number;
	avatar?: boolean;
	cols?: number;
}) {
	return (
		<div className={styles.rows}>
			{Array.from({ length: rows }, (_, i) => (
				<div key={i} className={styles.row}>
					{avatar && <Skel w={40} h={40} />}
					<Skel w={`${55 - ((i * 13) % 25)}%`} h={14} />
					{Array.from({ length: cols - 1 }, (_, c) => (
						<Skel key={c} w={48} h={12} className={styles.push} />
					))}
				</div>
			))}
		</div>
	);
}

/** Rejilla de fichas cuadradas (galería, logros) */
export function SkeletonGrid({
	count = 12,
	size = 96,
	fixed = false,
}: {
	count?: number;
	size?: number;
	/** Fichas de tamaño fijo en vez de estirarse hasta llenar la fila */
	fixed?: boolean;
}) {
	return (
		<div
			className={styles.grid}
			style={{
				gridTemplateColumns: fixed
					? `repeat(auto-fill, ${size}px)`
					: `repeat(auto-fill, minmax(${size}px, 1fr))`,
			}}
		>
			{Array.from({ length: count }, (_, i) => (
				<Skel key={i} w="100%" h="auto" className={styles.square} />
			))}
		</div>
	);
}

/** Página genérica: título, entradilla y unos párrafos */
export function SkeletonPage({ label = t("common:skeleton.cargandoPagina") }: { label?: string }) {
	return (
		<SkeletonRegion label={label} className={styles.page}>
			<Skel w={180} h={12} />
			<Skel w="min(420px, 80%)" h={44} />
			<Skel w="min(640px, 100%)" h={14} />
			<Skel w="min(560px, 90%)" h={14} />
			<div className={styles.cards}>
				<Skel h={150} />
				<Skel h={150} />
				<Skel h={150} />
			</div>
			<Skel w="95%" h={14} />
			<Skel w="88%" h={14} />
			<Skel w="70%" h={14} />
		</SkeletonRegion>
	);
}

/** Ficha de perfil: polaroid, nombre, nivel, separadores y contenido */
export function SkeletonProfile({
	label = t("common:skeleton.cargandoPerfil"),
}: {
	label?: string;
}) {
	return (
		<SkeletonRegion label={label} className={styles.profile}>
			<div className={styles.profileHead}>
				<Skel w="100%" h="auto" className={styles.polaroid} />
				<div className={styles.stack}>
					<Skel w={190} h={11} />
					<Skel w="min(320px, 90%)" h={46} />
					<div className={styles.level}>
						<Skel w={52} h={52} round />
						<Skel w="min(340px, 70%)" h={10} />
					</div>
					<Skel w={120} h={38} />
				</div>
			</div>
			<div className={styles.tabs}>
				{[90, 104, 130, 100, 86].map((w, i) => (
					<Skel key={i} w={w} h={38} />
				))}
			</div>
			<div className={styles.folder}>
				<Skel w={150} h={26} />
				<SkeletonGrid count={14} size={64} fixed />
				<Skel w="100%" h={12} />
			</div>
		</SkeletonRegion>
	);
}

// src/components/profile/information/honor/HonorFrame.tsx
// Marco de los logros. Se dibuja a la medida exacta del hueco para que ni las perlas
// ni las esquinas se deformen, y gana piezas con cada rango: cobre, plata, oro y platino.

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useGleam } from "../../../../hooks/ui/useGleam.ts";
import type { AchievementRank } from "../../../../utils/achievementProgress.ts";
import { METALS, type Metal } from "./metals.ts";
import { Corner, Crest } from "./ornaments.tsx";
import styles from "./HonorFrame.module.css";

interface Box {
	w: number;
	h: number;
	/** Escala de los adornos; la fija el CSS según el ancho de la pantalla */
	k: number;
}

type Stop = [offset: number, color: string, opacity?: number];

function Gradient({ id, from, to, stops }: { id: string; from: [number, number]; to: [number, number]; stops: Stop[] }) {
	return (
		<linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
			{stops.map(([offset, color, opacity]) => (
				<stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
			))}
		</linearGradient>
	);
}

type Shape = "convex" | "concave" | "flat";

/** Tira de moldura entre dos distancias al borde, con los lados a inglete y la luz arriba a la izquierda */
function Ring({ id, box: { w, h }, from: a, to: b, shape, metal: m }: { id: string; box: Box; from: number; to: number; shape: Shape; metal: Metal }) {
	const lit: Record<Shape, Stop[]> = {
		convex: [[0, m.mid], [0.3, m.shine], [0.6, m.light], [1, m.dark]],
		concave: [[0, m.dark], [0.45, m.mid], [1, m.shine]],
		flat: [[0, m.dark]],
	};
	const shaded: Record<Shape, Stop[]> = {
		convex: [[0, m.dark], [0.4, m.mid], [0.7, m.light], [1, m.mid]],
		concave: [[0, m.shine], [0.4, m.light], [1, m.dark]],
		flat: [[0, m.dark]],
	};
	return (
		<>
			<defs>
				<Gradient id={`${id}t`} from={[0, a]} to={[0, b]} stops={lit[shape]} />
				<Gradient id={`${id}l`} from={[a, 0]} to={[b, 0]} stops={lit[shape]} />
				<Gradient id={`${id}b`} from={[0, h - a]} to={[0, h - b]} stops={shaded[shape]} />
				<Gradient id={`${id}r`} from={[w - a, 0]} to={[w - b, 0]} stops={shaded[shape]} />
			</defs>
			<path fill={`url(#${id}t)`} d={`M${a} ${a}H${w - a}L${w - b} ${b}H${b}z`} />
			<path fill={`url(#${id}l)`} d={`M${a} ${a}V${h - a}L${b} ${h - b}V${b}z`} />
			<path fill={`url(#${id}b)`} d={`M${a} ${h - a}H${w - a}L${w - b} ${h - b}H${b}z`} />
			<path fill={`url(#${id}r)`} d={`M${w - a} ${a}V${h - a}L${w - b} ${h - b}V${b}z`} />
		</>
	);
}

/** Los cuatro lados a cierta distancia del borde, con el paso ajustado para que quepa exacto */
function sides({ w, h }: Box, inset: number, step: number) {
	const across = w - 2 * inset;
	const down = h - 2 * inset;
	const fit = (length: number) => length / Math.max(1, Math.round(length / step));
	return [
		{ d: `M${inset} ${inset}h${across}`, step: fit(across) },
		{ d: `M${w - inset} ${inset}v${down}`, step: fit(down) },
		{ d: `M${w - inset} ${h - inset}h${-across}`, step: fit(across) },
		{ d: `M${inset} ${h - inset}v${-down}`, step: fit(down) },
	];
}

/** Hilera de perlas */
function Beads({ box, at, radius: r, step, metal }: { box: Box; at: number; radius: number; step: number; metal: Metal }) {
	const shift = -0.25 * box.k;
	return sides(box, at, step).map((side) => (
		<g key={side.d} fill="none" strokeLinecap="round" strokeDasharray={`0 ${side.step}`}>
			<path d={side.d} stroke={metal.dark} strokeWidth={r * 2 + 1.2 * box.k} />
			<path d={side.d} stroke={metal.light} strokeWidth={r * 1.75} transform={`translate(${shift} ${shift})`} />
			<path d={side.d} stroke={metal.shine} strokeWidth={r * 0.75} transform={`translate(${-r * 0.35} ${-r * 0.35})`} />
		</g>
	));
}

/** Dentado, como el de una cornisa */
function Teeth({ box, at, width, step, metal }: { box: Box; at: number; width: number; step: number; metal: Metal }) {
	return sides(box, at, step).map((side) => (
		<path key={side.d} d={side.d} fill="none" stroke={metal.light} strokeWidth={width} strokeDasharray={side.step / 2} />
	));
}

// Tiras de cada marco, de fuera adentro, en unidades del dibujo original
const RINGS: Record<AchievementRank, { size: number; rings: [from: number, to: number, shape: Shape][] }> = {
	none: { size: 16, rings: [[0, 16, "convex"]] },
	bronze: { size: 17, rings: [[0, 3, "concave"], [3, 14, "convex"], [14, 17, "concave"]] },
	silver: { size: 22, rings: [[0, 5, "convex"], [5, 14, "concave"], [14, 19, "flat"], [19, 22, "concave"]] },
	gold: {
		size: 30,
		rings: [[0, 6, "convex"], [6, 10, "flat"], [10, 21, "convex"], [21, 26, "flat"], [26, 30, "concave"]],
	},
	platinum: {
		size: 36,
		rings: [
			[0, 3, "concave"],
			[3, 8, "flat"],
			[8, 13, "convex"],
			[13, 18, "flat"],
			[18, 27, "convex"],
			[27, 32, "flat"],
			[32, 36, "concave"],
		],
	},
};
const BEADS: Partial<Record<AchievementRank, number[]>> = { silver: [16.5], gold: [23.5], platinum: [5.5, 29.5] };

// Reflejos del pulido a lo largo del marco: [posición, intensidad]
const POLISH: [number, number][] = [[0, 0.35], [0.2, 0], [0.34, 0.4], [0.45, 0], [0.7, 0.32], [0.82, 0], [1, 0.2]];
const POLISH_PLATINUM: [number, number][] = [
	[0, 0.5], [0.12, 0], [0.22, 0.65], [0.3, 0.05], [0.47, 0.45], [0.55, 0], [0.7, 0.7], [0.78, 0], [1, 0.35],
];
const IRIDESCENCE: Stop[] = [
	[0, "#bfe9ff", 0.5], [0.25, "#e3c9ff", 0.55], [0.5, "#bff5e4", 0.5], [0.75, "#ffd9ec", 0.5], [1, "#bfe0ff", 0.5],
];

function Drawing({ rank, box }: { rank: AchievementRank; box: Box }) {
	const id = useId().replace(/\W/g, "");
	const sweep = useRef<SVGAnimateTransformElement>(null);
	const platinum = rank === "platinum";
	useGleam(() => sweep.current?.beginElement(), platinum);

	const { w, h, k } = box;
	const metal = METALS[rank];
	const { size, rings } = RINGS[rank];
	const thickness = metal.thickness * k;
	const u = thickness / size;
	const fill = `url(#${id}metal)`;
	// Solo la franja del marco, sin el hueco de dentro
	const band = `M0 0H${w}V${h}H0zM${thickness} ${thickness}V${h - thickness}H${w - thickness}V${thickness}z`;

	return (
		<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
			<defs>
				<Gradient
					id={`${id}metal`}
					from={[0, 0]}
					to={[60, 60]}
					stops={[[0, metal.shine], [0.35, metal.light], [0.7, metal.mid], [1, metal.dark]]}
				/>
				<Gradient
					id={`${id}polish`}
					from={[0, 0]}
					to={[w, h]}
					stops={(platinum ? POLISH_PLATINUM : POLISH).map(([at, alpha]) => [at, "#fff", alpha])}
				/>
				{platinum && (
					<>
						<Gradient id={`${id}iris`} from={[0, 0]} to={[w, h]} stops={IRIDESCENCE} />
						{/* Espera fuera del marco y lo cruza una vez en cada destello */}
						<linearGradient
							id={`${id}sweep`}
							gradientUnits="userSpaceOnUse"
							x1={-w * 0.5}
							y1={0}
							x2={-w * 0.2}
							y2={w * 0.12}
						>
							<stop offset={0} stopColor="#fff" stopOpacity={0} />
							<stop offset={0.5} stopColor="#fff" stopOpacity={0.95} />
							<stop offset={1} stopColor="#fff" stopOpacity={0} />
							<animateTransform
								ref={sweep}
								begin="indefinite"
								attributeName="gradientTransform"
								type="translate"
								values={`0 0;${w * 1.9} 0`}
								calcMode="spline"
								keyTimes="0;1"
								keySplines=".4 0 .4 1"
								dur="2.4s"
							/>
						</linearGradient>
					</>
				)}
			</defs>

			{rings.map(([from, to, shape], i) => (
				<Ring key={from} id={`${id}ring${i}`} box={box} from={from * u} to={to * u} shape={shape} metal={metal} />
			))}
			{rank === "none" ? (
				<path d={`M${thickness} ${thickness}V${h - thickness}H${w - thickness}V${thickness}z`} fill="none" stroke={metal.dark} />
			) : (
				<>
					{rank === "gold" && <Teeth box={box} at={8 * u} width={4 * u} step={7 * u} metal={metal} />}
					{platinum && <Teeth box={box} at={15.5 * u} width={5 * u} step={8 * u} metal={metal} />}
					{BEADS[rank]?.map((at) => (
						<Beads key={at} box={box} at={at * u} radius={2 * u} step={6.4 * u} metal={metal} />
					))}
					<path d={band} fillRule="evenodd" fill={`url(#${id}polish)`} />
					{platinum && <path d={band} fillRule="evenodd" fill={`url(#${id}iris)`} style={{ mixBlendMode: "color" }} />}
				</>
			)}

			{[[0, 0, 1, 1], [w, 0, -1, 1], [w, h, -1, -1], [0, h, 1, -1]].map(([x, y, sx, sy]) => (
				<g key={`${sx}${sy}`} transform={`translate(${x} ${y}) scale(${sx * k} ${sy * k})`}>
					<Corner rank={rank} metal={metal} fill={fill} />
				</g>
			))}
			<g transform={`translate(${w / 2} 0) scale(${k})`}>
				<Crest rank={rank} metal={metal} fill={fill} />
			</g>
			{platinum && <path d={band} fillRule="evenodd" fill={`url(#${id}sweep)`} style={{ mixBlendMode: "screen" }} />}
		</svg>
	);
}

interface HonorFrameProps {
	rank: AchievementRank;
	labelledBy: string;
	children: ReactNode;
}

export default function HonorFrame({ rank, labelledBy, children }: HonorFrameProps) {
	const frame = useRef<HTMLElement>(null);
	const [box, setBox] = useState<Box | null>(null);

	useLayoutEffect(() => {
		const el = frame.current;
		if (!el) return;
		const measure = () => {
			const k = Number(getComputedStyle(el).getPropertyValue("--escala")) || 1;
			const { width: w, height: h } = el.getBoundingClientRect();
			setBox((old) => (old && old.w === w && old.h === h && old.k === k ? old : { w, h, k }));
		};
		measure();
		// En el mismo fotograma: al filtrar cambia de alto y el dibujo no puede ir por detrás
		const observer = new ResizeObserver(() => flushSync(measure));
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	return (
		<section
			ref={frame}
			className={styles.frame}
			style={{ "--grosor": METALS[rank].thickness } as CSSProperties}
			data-rank={rank}
			aria-labelledby={labelledBy}
		>
			{children}
			<div className={styles.drawing} aria-hidden="true">
				{box && box.w > 0 && <Drawing rank={rank} box={box} />}
			</div>
		</section>
	);
}

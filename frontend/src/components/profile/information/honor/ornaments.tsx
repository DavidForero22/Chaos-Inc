// src/components/profile/information/honor/ornaments.tsx
// Piezas sueltas del marco de logros: hojas, gemas, esquinas y remate superior.

import { memo } from "react";
import type { AchievementRank } from "../../../../utils/achievementProgress.ts";
import type { Metal } from "./metals.ts";

interface PieceProps {
	metal: Metal;
	/** Relleno metálico ya definido en el SVG, como `url(#…)` */
	fill: string;
}

interface LeafProps extends PieceProps {
	x: number;
	y: number;
	angle: number;
	length: number;
	width?: number;
}

function Leaf({ metal, fill, x, y, angle, length: l, width: w = 0.34 }: LeafProps) {
	return (
		<g transform={`translate(${x} ${y}) rotate(${angle})`} stroke={metal.dark}>
			<path
				d={`M0 0C${l * 0.25} ${-l * w} ${l * 0.7} ${-l * w * 0.9} ${l} 0C${l * 0.7} ${l * w * 0.9} ${l * 0.25} ${l * w} 0 0z`}
				fill={fill}
				strokeWidth={0.9}
			/>
			<path d={`M${l * 0.12} 0H${l * 0.82}`} strokeWidth={0.7} opacity={0.7} />
		</g>
	);
}

function Gem({ metal, fill, x, y, r }: PieceProps & { x: number; y: number; r: number }) {
	return (
		<g transform={`translate(${x} ${y})`}>
			<circle r={r + 2.4} fill={fill} stroke={metal.dark} />
			<path d={`M0 ${-r}L${r} 0L0 ${r}L${-r} 0z`} fill="#8fd8ef" stroke="#2f7f9c" strokeWidth={0.8} />
			<path d={`M0 ${-r}L${r * 0.4} 0L0 ${r}L${-r} 0z`} fill="#d9f6ff" />
			<path d={`M0 ${-r}L${r * 0.4} 0H${-r}z`} fill="#fff" />
		</g>
	);
}

// Hojas que salen de la esquina: [x, y, ángulo, largo, ancho]
const SCROLL = [
	[18, 12, 3, 56, 0.17],
	[12, 18, 87, 56, 0.17],
	[17, 15, 16, 40, 0.24],
	[15, 17, 74, 40, 0.24],
	[13, 13, 31, 30, 0.32],
	[13, 13, 59, 30, 0.32],
	[9, 9, 45, 34, 0.34],
];

function Scroll({ size, ...piece }: PieceProps & { size: number }) {
	return SCROLL.map(([x, y, angle, length, width]) => (
		<Leaf key={angle} {...piece} x={x * size} y={y * size} angle={angle} length={length * size} width={width} />
	));
}

interface OrnamentProps extends PieceProps {
	rank: AchievementRank;
}

/** Esquina superior izquierda; las otras tres son su reflejo */
export const Corner = memo(function Corner({ rank, metal, fill }: OrnamentProps) {
	const piece = { metal, fill };
	switch (rank) {
		case "bronze":
			return (
				<g stroke={metal.dark}>
					<circle cx={8.5} cy={8.5} r={4.4} fill={fill} />
					<path d="M5.6 11.4L11.4 5.6" strokeWidth={1.5} />
				</g>
			);
		case "silver":
			return (
				<>
					<rect x={-1} y={-1} width={25} height={25} fill={fill} stroke={metal.dark} />
					<rect x={3} y={3} width={17} height={17} fill="none" stroke={metal.dark} strokeWidth={0.8} />
					{[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
						<Leaf key={angle} {...piece} x={11.5} y={11.5} angle={angle} length={7.5} width={0.4} />
					))}
					<circle cx={11.5} cy={11.5} r={2.4} fill={metal.shine} stroke={metal.dark} strokeWidth={0.8} />
				</>
			);
		case "gold":
			return (
				<>
					<rect x={-3} y={-3} width={30} height={30} rx={7} fill={fill} stroke={metal.dark} />
					<Scroll {...piece} size={1} />
					<circle cx={12} cy={12} r={6} fill={fill} stroke={metal.dark} />
					<circle cx={10.6} cy={10.6} r={2} fill={metal.shine} />
				</>
			);
		case "platinum":
			return (
				<>
					<rect x={-5} y={-5} width={37} height={37} rx={9} fill={fill} stroke={metal.dark} />
					<Scroll {...piece} size={1.32} />
					<Gem {...piece} x={14} y={14} r={7} />
				</>
			);
		default:
			return null;
	}
});

function LaurelBranch({ side, ...piece }: PieceProps & { side: 1 | -1 }) {
	return (
		<>
			<path
				d={`M${side * 8} 7Q${side * 50} -14 ${side * 98} 8`}
				fill="none"
				stroke={piece.metal.dark}
				strokeWidth={2}
			/>
			{Array.from({ length: 9 }, (_, i) => {
				const x = side * (16 + i * 9.2);
				const y = 4 - Math.sin((i / 8) * 1.5) * 13 + i * 1.7;
				const up = -34 + i * 5;
				const down = 36 - i * 2;
				return (
					<g key={i}>
						<Leaf {...piece} x={x} y={y} angle={side > 0 ? up : 180 - up} length={18 - i * 0.8} width={0.3} />
						<Leaf {...piece} x={x} y={y + 1.5} angle={side > 0 ? down : 180 - down} length={14 - i * 0.7} width={0.3} />
					</g>
				);
			})}
		</>
	);
}

/** Remate del centro del lado superior. Sobresale poco, para caber en el margen de siempre */
export const Crest = memo(function Crest({ rank, metal, fill }: OrnamentProps) {
	const piece = { metal, fill };
	if (rank === "gold") {
		return (
			<g transform="translate(0 12)">
				{[-78, -52, -26, 0, 26, 52, 78].map((angle) => (
					<Leaf key={angle} {...piece} x={0} y={8} angle={angle - 90} length={angle ? 26 : 31} width={0.26} />
				))}
				<Leaf {...piece} x={8} y={8} angle={8} length={44} width={0.16} />
				<Leaf {...piece} x={-8} y={8} angle={172} length={44} width={0.16} />
				<circle cy={8} r={6.5} fill={fill} stroke={metal.dark} />
				<circle cx={-1.6} cy={6.4} r={2} fill={metal.shine} />
			</g>
		);
	}
	if (rank === "platinum") {
		return (
			<g transform="translate(0 18)">
				<LaurelBranch {...piece} side={1} />
				<LaurelBranch {...piece} side={-1} />
				{[-60, -30, 0, 30, 60].map((angle) => (
					<Leaf key={angle} {...piece} x={0} y={2} angle={angle - 90} length={angle ? 26 : 32} width={0.27} />
				))}
				<circle cy={6} r={14} fill={fill} stroke={metal.dark} strokeWidth={1.3} />
				<Gem {...piece} x={0} y={6} r={8.5} />
			</g>
		);
	}
	return null;
});

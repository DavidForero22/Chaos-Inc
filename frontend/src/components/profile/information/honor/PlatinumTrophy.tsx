// src/components/profile/information/honor/PlatinumTrophy.tsx
// Copa de platino: solo la tiene quien ha conseguido todos los logros activos.

import { useId, useRef } from "react";
import { useGleam } from "../../../../hooks/ui/useGleam.ts";
import { t } from "../../../../i18n/index.ts";
import styles from "./PlatinumTrophy.module.css";

const INK = "#34505f";
const BOWL = "M50 36H150C150 92 134 124 100 128C66 124 50 92 50 36z";
const HANDLE = "M54 48C14 40 14 96 66 104";
const STAR = "M100 54L106.5 68.5L122 70L110.5 80.5L114 96L100 88L86 96L89.5 80.5L78 70L93.5 68.5z";

const PLATINUM: [number, string][] = [
	[0, "#6d8b9c"], [0.14, "#e6f2f7"], [0.28, "#a9c3d1"], [0.42, "#ffffff"],
	[0.6, "#c3d6e0"], [0.78, "#7d9aaa"], [0.92, "#cfe3ec"], [1, "#58747f"],
];
const IRIDESCENCE: [number, string][] = [[0, "#bfe9ff"], [0.3, "#e2ccff"], [0.6, "#c2f5e6"], [1, "#ffdcee"]];
const PEDESTAL: [number, string][] = [[0, "#101a20"], [0.25, "#40555f"], [0.5, "#1c2a32"], [1, "#0a1116"]];

// Centelleos: [x, y, tamaño]
const SPARKLES = [[40, 30, 10], [164, 52, 13], [150, 14, 7], [30, 120, 7]];

const stops = (list: [number, string][]) =>
	list.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);

export default function PlatinumTrophy() {
	const id = useId().replace(/\W/g, "");
	const sparkles = useRef<SVGGElement>(null);

	useGleam(() => {
		[...(sparkles.current?.children ?? [])].forEach((sparkle, i) =>
			sparkle.animate(
				[
					{ transform: "scale(0)", opacity: 0 },
					{ transform: "scale(1)", opacity: 1, offset: 0.45 },
					{ transform: "scale(0)", opacity: 0 },
				],
				{ duration: 900, delay: 250 + i * 380, easing: "ease-in-out" },
			),
		);
	});

	const metal = { fill: `url(#${id}cup)`, stroke: INK, strokeWidth: 2 };
	const pedestal = { fill: `url(#${id}base)`, stroke: "#0a1116", strokeWidth: 2 };

	return (
		<div className={styles.shelf} title={t("profile:platinumTrophy.label")}>
			<svg className={styles.cup} viewBox="10 -16 180 236" role="img" aria-label={t("profile:platinumTrophy.label")}>
				<defs>
					<linearGradient id={`${id}cup`}>{stops(PLATINUM)}</linearGradient>
					<linearGradient id={`${id}iris`} x2="1" y2="1">
						{stops(IRIDESCENCE)}
					</linearGradient>
					<linearGradient id={`${id}base`}>{stops(PEDESTAL)}</linearGradient>
				</defs>

				{/* Asas */}
				<g fill="none">
					<path d={HANDLE} stroke={INK} strokeWidth={13} />
					<path d={HANDLE} stroke="#cfe0e9" strokeWidth={9} />
					<path d={HANDLE} stroke="#fff" strokeWidth={3} transform="translate(-1 -1.5)" />
					<g transform="translate(200) scale(-1 1)">
						<path d={HANDLE} stroke={INK} strokeWidth={13} />
						<path d={HANDLE} stroke="#a5bfcd" strokeWidth={9} />
						<path d={HANDLE} stroke="#eef6fa" strokeWidth={2.5} />
					</g>
				</g>

				{/* Pie y peana */}
				<path d="M91 126H109L112 150H88z" {...metal} />
				<ellipse cx={100} cy={138} rx={15} ry={6} {...metal} />
				<path d="M80 150H120L128 164H72z" {...metal} />
				<path d="M60 164H140V200H60z" {...pedestal} />
				<path d="M52 200H148V212H52z" {...pedestal} />
				<rect x={72} y={173} width={56} height={18} rx={2} {...metal} />
				<text x={100} y={186.5} textAnchor="middle" fill={INK} letterSpacing={1} style={{ font: "700 12px var(--ar-titulo)" }}>
					100 %
				</text>

				{/* Copa */}
				<path d={BOWL} {...metal} />
				<path d={BOWL} fill={`url(#${id}iris)`} opacity={0.75} style={{ mixBlendMode: "color" }} />
				<path d="M58 92C80 104 120 104 142 92" fill="none" stroke={INK} strokeWidth={1.5} opacity={0.55} />
				<ellipse cx={100} cy={36} rx={50} ry={9} {...metal} />
				<ellipse cx={100} cy={36} rx={43} ry={6} fill="#4a6a7b" />
				<path d={STAR} fill="#fff" stroke={INK} strokeWidth={2} strokeLinejoin="round" />

				<g ref={sparkles} fill="#fff" stroke="#6fb4d0" strokeWidth={0.8}>
					{SPARKLES.map(([x, y, r]) => (
						<path
							key={x}
							className={styles.sparkle}
							style={{ transformOrigin: `${x}px ${y}px` }}
							d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`}
						/>
					))}
				</g>
			</svg>
		</div>
	);
}

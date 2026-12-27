// src/components/game/board/OfficeDecor.tsx
// Los muebles que llenan los extremos de la oficina en pantallas ultrapanorámicas.
// Cada lado son dos columnas y cada mueble tiene su hueco: ninguno pisa a otro.

import { memo, type ReactNode } from "react";
import { DEFAULT_LOOK } from "../../character/pieces.ts";
import { drawCharacter, faceView, INK } from "../../character/draw.ts";
import styles from "./OfficeDecor.module.css";
import { t } from "../../../i18n/index.ts";

const LETTER = '"Londrina Solid", "Bahnschrift", Impact, sans-serif';

/** Un mueble, con el origen en el centro de su base (o en su centro si cuelga de la pared) */
function Piece({ x, y, scale = 1, children }: { x: number; y: number; scale?: number; children: ReactNode }) {
	return <g transform={`translate(${x} ${y}) scale(${scale})`}>{children}</g>;
}

const Shadow = ({ width }: { width: number }) => <ellipse rx={width} ry="13" fill="#0003" stroke="none" />;

function NoticeBoard() {
	return (
		<>
			<path d="M-132-83h264V83h-264z" fill="#7a4c2c" />
			<path d="M-118-69h236V69h-236z" fill="#c08a55" />
			<g strokeWidth="3.5">
				<path d="M-104-54h58v50h-58z" fill="#ffd935" transform="rotate(-4 -75 -30)" />
				<path d="M-34-58h54v70h-54z" fill="#fff" />
				<path d="M-26-40h36M-26-28h36M-26-16h24" stroke="#8a857a" />
				<path d="M38-52h64v44H38z" fill="#ffb3ac" transform="rotate(5 70 -30)" />
				<path d="M-98 16h74v42h-74z" fill="#d6e6ff" transform="rotate(3 -60 36)" />
				<path d="M12 26h90v34H12z" fill="#fff" />
				<path d="m20 52 18-14 16 8 34-14" fill="none" stroke="#c9281f" strokeWidth="5" />
			</g>
			<g fill="#c9281f" strokeWidth="2.5">
				<circle cx="-75" cy="-50" r="5" />
				<circle cx="-7" cy="-53" r="5" />
				<circle cx="70" cy="-46" r="5" />
				<circle cx="-60" cy="20" r="5" />
			</g>
		</>
	);
}

function Clock() {
	return (
		<>
			<circle r="50" fill="#fdf6e6" />
			<path d="M0-40v8M0 40v-8M40 0h-8M-40 0h8" />
			<path d="M0 0v-28M0 0l20 13" strokeWidth="7" strokeLinecap="round" />
			<path d="m0 0-24 18" stroke="#c9281f" strokeWidth="3" />
			<circle r="5" fill={INK} />
		</>
	);
}

function WaterCooler() {
	const bottle = "M-24-212v-14c-26-12-26-24-26-38v-74q0-12 12-12h76q12 0 12 12v74c0 14 0 26-26 38v14z";
	return (
		<>
			<Shadow width={72} />
			<rect x="-56" y="-210" width="112" height="208" rx="6" fill="#efe7d2" />
			<path d="M-56-60H56" />
			<path d="M-38-178h76v66h-76z" fill="#5f7780" />
			<path d="M-20-178v22M20-178v22" strokeWidth="13" />
			<path d="M-20-176v16" stroke="#c9281f" strokeWidth="7" />
			<path d="M20-176v16" stroke="#1e63e0" strokeWidth="7" />
			<path d="M-13-130h26l-4 18H-9z" fill="#fff" strokeWidth="3.5" />
			<path d={bottle} fill="#9fd0e6" />
			<path d="M-48-312q28 12 48 0t48 0v48c0 16 0 26-24 38h-48c-24-12-24-22-24-38z" fill="#5eabd0" stroke="none" />
			<path d="M-34-330v68" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
			<g fill="#dff2fa" stroke="none">
				<circle cx="8" cy="-262" r="6" />
				<circle cx="22" cy="-284" r="8" />
				<circle cx="4" cy="-298" r="4" />
			</g>
			<path d={bottle} fill="none" />
		</>
	);
}

/** Ángulo, largo y color de cada hoja, de atrás adelante */
const LEAVES: [number, number, string][] = [
	[-68, 112, "#3c7a49"],
	[66, 114, "#3c7a49"],
	[-38, 150, "#4f9359"],
	[40, 154, "#4f9359"],
	[0, 180, "#66aa68"],
	[-88, 80, "#4f9359"],
	[88, 82, "#66aa68"],
];

function Plant() {
	return (
		<>
			<Shadow width={66} />
			<g transform="translate(0 -96)">
				{LEAVES.map(([angle, long, color]) => (
					<g key={angle} transform={`rotate(${angle})`}>
						<path
							d={`M0 0C${-long * 0.26} ${-long * 0.35} ${-long * 0.2} ${-long * 0.8} 0 ${-long}C${long * 0.2} ${-long * 0.8} ${long * 0.26} ${-long * 0.35} 0 0Z`}
							fill={color}
						/>
						<path d={`M0-8V${-long * 0.72}`} strokeWidth="3" />
					</g>
				))}
			</g>
			<path d="M-52-100H52L40 0h-80z" fill="#c4633c" />
			<path d="M-60-112H60v26H-60z" fill="#d87a50" />
		</>
	);
}

function PaperBin() {
	return (
		<>
			<Shadow width={44} />
			<g fill="#fff" strokeWidth="4">
				<circle cx="-14" cy="-86" r="16" />
				<circle cx="14" cy="-90" r="18" />
				<circle cx="68" cy="-12" r="14" />
			</g>
			<path d="M-40-82h80L30 0h-60z" fill="#7f8f95" />
			<path d="m-20-78 5 74M0-78v74m20-74L15-4" strokeWidth="3.5" />
		</>
	);
}

function Window() {
	return (
		<>
			<path d="M-71-52H71V50H-71z" fill="#d6e6ea" />
			<path d="M-67 50V18h22V2h24v28H-1V-6h26v40h18V12h24v38z" fill="#8ea9b4" stroke="none" />
			<path d="M0-52V50M-71-14H71" />
			<path d="M-69-44H69M-69-34H69M-69-24H69" stroke="#efe7d2" strokeWidth="6" />
			<path d="M-77 56H77" strokeWidth="8" />
		</>
	);
}

/** El empleado del mes es siempre el mismo: nadie recuerda haberle visto trabajar */
function EmployeeOfTheMonth() {
	return (
		<>
			<path d="M-52-74H52V64H-52z" fill="#ffd935" />
			<path d="M-38-62h76v80h-76z" fill="#a9c4ce" strokeWidth="4" />
			<svg
				x="-36"
				y="-60"
				width="72"
				height="76"
				viewBox={faceView(DEFAULT_LOOK)}
				strokeLinecap="round"
				dangerouslySetInnerHTML={{ __html: drawCharacter(DEFAULT_LOOK) }}
			/>
			<g fill={INK} stroke="none" fontFamily={LETTER} fontSize="19" textAnchor="middle">
				<text y="38" textLength="80" lengthAdjust="spacingAndGlyphs">{t("game:officeDecor.empleado")}</text>
				<text y="56">{t("game:officeDecor.delMes")}</text>
			</g>
		</>
	);
}

function Copier() {
	return (
		<>
			<Shadow width={126} />
			<path d="M-118-170h236v168h-236z" fill="#d9d2bf" />
			<path d="M-118-170h236v30h-236z" fill="#b9b2a0" />
			<path d="M-96-122H54v44H-96zM-96-60H54v44H-96z" fill="#c9c1ac" />
			<path d="M-36-100H-6M-36-38H-6" strokeWidth="7" />
			<rect x="-128" y="-214" width="256" height="46" rx="5" fill="#41606f" />
			<path d="m-120-218 16-72h216l10 72z" fill="#efe7d2" />
			<path d="M-112-219h228" stroke="#fff6a8" strokeWidth="8" />
			<path d="M56-206h58v30H56z" fill="#8fd08a" />
			<circle cx="26" cy="-191" r="8" fill="#c9281f" />
			<circle cx="2" cy="-191" r="8" fill="#ffd935" />
		</>
	);
}

/** Dónde ha caído cada hoja y cuánto ha girado */
const SHEETS = [[-62, 4, -14], [2, 30, 18], [66, 0, 34], [-34, 66, 8], [54, 72, -9]];

function FallenSheets() {
	return SHEETS.map(([x, y, turn]) => (
		<g key={x} transform={`translate(${x} ${y}) rotate(${turn})`} strokeWidth="4">
			<path d="M-22-14h44v28h-44z" fill="#fff" />
			<path d="M-13-5h25M-13 4H6" strokeWidth="3" stroke="#8a857a" />
		</g>
	));
}

/** Una columna de 228 × 768 unidades, tan alta como el dibujo de la mesa */
function Column({ inner = false, children }: { inner?: boolean; children: ReactNode }) {
	return (
		<svg
			viewBox="0 0 228 768"
			className={`${styles.column} ${inner ? styles.inner : ""}`}
			fill="none"
			stroke={INK}
			strokeWidth="5"
			strokeLinejoin="round"
			focusable="false"
		>
			{children}
		</svg>
	);
}

export const OfficeDecor = memo(function OfficeDecor() {
	return (
		<>
			<div className={`${styles.side} ${styles.left}`}>
				<Column>
					<Piece x={116} y={100} scale={0.8}><NoticeBoard /></Piece>
					<Piece x={114} y={590}><WaterCooler /></Piece>
				</Column>
				<Column inner>
					<Piece x={114} y={100}><Clock /></Piece>
					<Piece x={114} y={510} scale={0.95}><Plant /></Piece>
					<Piece x={100} y={690}><PaperBin /></Piece>
				</Column>
			</div>
			<div className={`${styles.side} ${styles.right}`}>
				<Column inner>
					<Piece x={114} y={104}><Window /></Piece>
					<Piece x={114} y={510} scale={0.95}><Plant /></Piece>
				</Column>
				<Column>
					<Piece x={114} y={108}><EmployeeOfTheMonth /></Piece>
					<Piece x={114} y={540} scale={0.86}><Copier /></Piece>
					<Piece x={110} y={610}><FallenSheets /></Piece>
				</Column>
			</div>
		</>
	);
});

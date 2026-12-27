// scripts/check-colors.ts
// Avisa si aparece un color escrito a mano (bun run check:colors; también al compilar). Los colores salen de
// src/styles/temas.css: así funcionan en claro y en oscuro. Cómo elegirlos: «Estilos y diseño» en el README.
//
// Se permiten al declarar una variable (--marco: #5a4634) y dentro de un bloque :root[data-tema="…"].
// Los que ya había están en check-colors.json. Si uno nuevo está justificado: bun run check:colors --update

import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const KNOWN = "scripts/check-colors.json";
const HEX = "#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\\w-])";
/** Los colores de serie de Tailwind tampoco cambian con el tema: bg-gray-200, text-red-600… */
const TAILWIND = "\\b(?:bg|text|border|outline|ring|fill|stroke|from|via|to|decoration|accent|shadow|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}\\b";

/** Paletas, dibujos y herramientas de depuración: llevan sus propios colores */
const FREE = [
	"styles/",
	"intro/",
	"components/character/",
	"components/festive/",
	"components/game/board/OfficeDecor.tsx",
	"components/game/lab/",
	"components/game/overlays/debug/",
	"components/lobby/MeetingRoomScene.tsx",
	"components/profile/stats/graphs/chartTheme.ts",
];

/** Tapa un trozo sin mover las líneas */
const blank = (text: string) => text.replace(/[^\n]/g, " ");

function colorsOf(file: string) {
	let code = readFileSync(`src/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, blank);
	if (file.endsWith(".css")) code = code.replace(/:root\[data-tema[^{]*\{[^}]*\}/g, blank).replace(/--[\w-]+\s*:[^;}]*/g, blank);
	else code = code.replace(/(^|\s)\/\/.*$/gm, blank);
	return [...code.matchAll(new RegExp(`${HEX}|${TAILWIND}`, "gi"))].map((match) => ({
		color: match[0].toLowerCase(),
		line: code.slice(0, match.index).split("\n").length,
	}));
}

const found = readdirSync("src", { recursive: true })
	.map((file) => String(file).replaceAll("\\", "/"))
	.filter((file) => /\.(css|tsx?)$/.test(file) && !FREE.some((path) => file.startsWith(path)))
	.sort()
	.map((file) => ({ file, colors: colorsOf(file) }))
	.filter(({ colors }) => colors.length);

if (process.argv.includes("--update")) {
	const lines = found.map(({ file, colors }) => `\t${JSON.stringify(file)}: ${JSON.stringify([...new Set(colors.map(({ color }) => color))].sort().join(" "))}`);
	writeFileSync(KNOWN, `{\n${lines.join(",\n")}\n}\n`);
	console.log(`Colores anotados en ${KNOWN}.`);
} else {
	const known: Record<string, string> = JSON.parse(readFileSync(KNOWN, "utf8"));
	const added = found.flatMap(({ file, colors }) => {
		const old = new Set(known[file]?.split(" "));
		return colors.filter(({ color }) => !old.has(color)).map(({ color, line }) => `  · src/${file}:${line} ${color}`);
	});
	if (added.length) {
		console.error(`Colores escritos a mano (${added.length}). Usa una variable de src/styles/temas.css:\n${added.join("\n")}`);
		process.exit(1);
	}
	console.log("Colores correctos: ninguno nuevo escrito a mano.");
}

// src/components/festive/shapes.ts
// Figuras sueltas de las fiestas y utilidades para componerlas. Todo es texto SVG fijo.

export const INK = "#14100f";

/** Números «al azar» que salen siempre iguales, para que los adornos no cambien en cada visita */
export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const place = (x: number, y: number, scale: number, angle: number, shape: string) =>
	`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${scale.toFixed(2)})">${shape}</g>`;

/** Repite una figura girándola alrededor del centro */
export const ring = (times: number, shape: string, from = 0) =>
	Array.from({ length: times }, (_, i) => `<g transform="rotate(${from + (i * 360) / times})">${shape}</g>`).join("");

export const pick = <T>(list: T[], random: number) => list[Math.floor(random * list.length)];

export const LEAF_GREENS = ["#3c6f2c", "#5a8d3c", "#2f5a26", "#72a24a"];
export const AUTUMN = ["#b5531c", "#c9791f", "#8f3a18", "#a86a24", "#74351c"];

const CLOVER_LEAF = "M0 1C-5 -4 -13 -8 -10 -15C-8 -20 -2 -18 0 -14C2 -18 8 -20 10 -15C13 -8 5 -4 0 1z";
export const cloverLeaf = (color: string) => `<path d="${CLOVER_LEAF}" fill="${color}" stroke="#1f4417" stroke-width=".8"/>`;
export const clover = (color: string) =>
	ring(3, `${cloverLeaf(color)}<path d="M-7 -11Q0 -5 7 -11" fill="none" stroke="#cfe6a8" stroke-width="1.5" opacity=".55"/>`);

export const plumFlower = (r: number, color: string) =>
	ring(5, `<path d="M0 0C${-r * 0.75} ${-r * 0.35} ${-r * 0.6} ${-r} 0 ${-r * 0.95}C${r * 0.6} ${-r} ${r * 0.75} ${-r * 0.35} 0 0z" fill="${color}" stroke="#a8455c" stroke-width=".7"/>`) +
	ring(7, `<path d="M0 0V${-r * 0.42}" stroke="#8c2438" stroke-width=".8"/><circle cy="${-r * 0.45}" r="1" fill="#e8b84a"/>`);

export const mapleLeaf = (color: string) =>
	`<path d="M0 0C-4 -3 -9 -2 -12 -6C-9 -8 -11 -11 -15 -14C-10 -15 -9 -18 -9 -23C-5 -21 -3 -24 0 -31C3 -24 5 -21 9 -23C9 -18 10 -15 15 -14C11 -11 9 -8 12 -6C9 -2 4 -3 0 0z" fill="${color}" stroke="#3f1c0c" stroke-width=".8"/><path d="M0 7V-26M0 -5L-9 -8M0 -5L9 -8M0 -12L-9 -15M0 -12L9 -15" fill="none" stroke="#3f1c0c" stroke-width=".9" opacity=".65"/>`;

/** Convierte un dibujo en imagen para usarlo de fondo o en <img> */
export const toImage = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Sombra sobre la madera; con poca luz el adorno se oscurece también */
export const onDesk = (x: number, y: number, width: number, height: number, dark: boolean, shape: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"><filter id="s" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${width}" height="${height}" color-interpolation-filters="sRGB">${
		dark ? '<feComponentTransfer><feFuncR type="linear" slope=".78"/><feFuncG type="linear" slope=".78"/><feFuncB type="linear" slope=".78"/></feComponentTransfer>' : ""
	}<feDropShadow dx="3" dy="6" stdDeviation="3.5" flood-opacity=".6"/></filter><g filter="url(#s)">${shape}</g></svg>`;

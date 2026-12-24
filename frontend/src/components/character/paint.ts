// src/components/character/paint.ts
// Tinta y mezclas de color que comparten draw.ts y special.ts.

export const INK = "#14100f";
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, k: number) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, "0")).join("");
export const dark = (c: string, k = 0.26) => mix(c, "#1a1030", k);
export const light = (c: string, k = 0.2) => mix(c, "#fff6dd", k);

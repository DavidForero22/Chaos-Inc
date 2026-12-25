// src/components/profile/stats/graphs/chartTheme.ts
// Lo que comparten las gráficas del perfil: colores de cada tema, letra y ficha emergente.
// ECharts dibuja con colores ya resueltos, así que aquí no sirven las variables de temas.css.

import { useSyncExternalStore } from "react";

const LIGHT = {
	ink: "#2b2b2b",
	muted: "#50575c",
	navy: "#1e3a8a",
	navyArea: "rgba(30,58,138,0.18)",
	red: "#b91c1c",
	line: "rgba(43,43,43,0.15)",
	bands: ["rgba(255,255,255,0.05)", "rgba(43,43,43,0.04)"],
	pointer: "rgba(43,43,43,0.08)",
	paper: "#ffffff",
	roles: ["#1e3a8a", "#374151", "#b91c1c", "#92400e", "#064e3b", "#4c1d95"],
};

const DARK: ChartColors = {
	ink: "#efe7d8",
	muted: "#c4b9a6",
	navy: "#7fa3ee",
	navyArea: "rgba(127,163,238,0.25)",
	red: "#e8695b",
	line: "rgba(239,231,216,0.2)",
	bands: ["rgba(239,231,216,0.02)", "rgba(239,231,216,0.06)"],
	pointer: "rgba(239,231,216,0.1)",
	paper: "#2c2824",
	roles: ["#7fa3ee", "#a9b4c2", "#e8695b", "#dba14e", "#6fbf9b", "#b79be8"],
};

export type ChartColors = typeof LIGHT;

export const FONT = "'Courier New', Courier, monospace";
export const FONT_XS = 10;
export const FONT_SM = 11;
export const FONT_LG = 13;

const isDark = () => document.documentElement.dataset.tema === "oscuro";

function onThemeChange(notify: () => void) {
	const observer = new MutationObserver(notify);
	observer.observe(document.documentElement, { attributeFilter: ["data-tema"] });
	return () => observer.disconnect();
}

/** Colores del tema que se está viendo. La gráfica se redibuja al cambiarlo */
export const useChartColors = () => (useSyncExternalStore(onThemeChange, isDark) ? DARK : LIGHT);

/** Fondo y letra de cualquier gráfica */
export const chartBase = (c: ChartColors) => ({
	backgroundColor: "transparent",
	textStyle: { fontFamily: FONT, color: c.ink, fontSize: FONT_SM },
});

/** Aspecto de la ficha que sale al pasar el ratón */
export const chartTooltip = (c: ChartColors) => ({
	confine: false,
	appendToBody: true,
	backgroundColor: c.paper,
	textStyle: { fontFamily: FONT, fontSize: FONT_LG, color: c.ink },
	extraCssText: `
  font-family: Courier New, Courier, monospace;
  font-size: ${FONT_LG}px;
  font-weight: 700;
  color: ${c.ink};
  box-shadow: 0 4px 16px rgba(0,0,0,0.18);
  border: 1.5px solid ${c.ink} !important;
  border-radius: 0 !important;
  padding: 10px 14px !important;
  line-height: 1.7;
`,
});

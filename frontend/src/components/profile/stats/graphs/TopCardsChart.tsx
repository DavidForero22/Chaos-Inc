// src/components/profile/graphs/TopCardsChart.tsx
import Chart from "./Chart";
import type { EChartsOption } from "echarts";
import { FONT, FONT_LG, FONT_SM, FONT_XS, chartBase, chartTooltip, useChartColors } from "./chartTheme";
import styles from "../GraphsProfile.module.css";
import { t } from "../../../../i18n";

interface TopCardsChartProps {
	topCards: { id: number; name: string; count: number }[];
}

function topCardsDescription(cards: TopCardsChartProps["topCards"]) {
	if (cards.length === 0) return t("profile:topCardsChart.sinDatosDeCartasMasUsadas");
	return (
		t("profile:topCardsChart.cartasMasUsadas") +
		cards.map((c) => t("profile:topCardsChart.usos", { name: c.name, count: c.count })).join("; ")
	);
}

export default function TopCardsChart({ topCards }: TopCardsChartProps) {
	const C = useChartColors();
	const option: EChartsOption = {
		...chartBase(C),
		tooltip: {
			trigger: "axis",
			axisPointer: { type: "shadow", shadowStyle: { color: C.pointer } },
			formatter: (params: any) => {
				const p = params[0];
				return t("profile:topCardsChart.detalle", { name: p.name, count: p.value });
			},
			...chartTooltip(C),
		},
		grid: { top: 8, bottom: 36, left: 150, right: 56 },
		xAxis: {
			type: "value",
			minInterval: 1,
			axisLabel: { fontSize: FONT_XS, fontFamily: FONT, color: C.muted },
			splitLine: { lineStyle: { color: C.line } },
		},
		yAxis: {
			type: "category",
			data: [...topCards].reverse().map((c) => c.name),
			axisLabel: {
				fontSize: FONT_SM,
				fontWeight: 900,
				fontFamily: FONT,
				color: C.ink,
				width: 140,
				overflow: "truncate",
			},
			axisTick: { show: false },
			axisLine: { show: false },
		},
		series: [
			{
				type: "bar",
				barMaxWidth: 22,
				data: [...topCards].reverse().map((c) => ({
					value: c.count,
					label: {
						show: true,
						position: "right",
						formatter: `{c}x`,
						fontSize: FONT_LG,
						fontWeight: 900,
						fontFamily: FONT,
						color: C.ink,
					},
					itemStyle: { color: C.navy },
				})),
			},
		],
	};

	return (
		<>
			<p className={styles.chartTitle}>{t("profile:topCardsChart.cartasMasUsadas2")}</p>
			<div className="sr-only">{topCardsDescription(topCards)}</div>
			<div aria-hidden="true">
				<Chart
					option={option}
					style={{ height: Math.max(200, topCards.length * 42 + 60) }}
					opts={{ renderer: "svg" }}
				/>
			</div>
		</>
	);
}

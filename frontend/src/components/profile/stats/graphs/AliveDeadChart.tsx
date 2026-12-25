// src/components/profile/graphs/AliveDeadChart.tsx
import Chart from "./Chart";
import type { EChartsOption } from "echarts";
import { FONT, FONT_LG, FONT_SM, chartBase, chartTooltip, useChartColors } from "./chartTheme";
import styles from "../GraphsProfile.module.css";
import { t } from "../../../../i18n";

interface AliveDeadChartProps {
	aliveDeadData: { alive: number; dead: number };
	totalGames: number;
}

function aliveDeadDescription(alive: number, dead: number, total: number) {
	if (total === 0) return t("profile:aliveDeadChart.sinDatosDeSupervivencia");
	const alivePct = ((alive / total) * 100).toFixed(0);
	const deadPct = ((dead / total) * 100).toFixed(0);
	return t("profile:aliveDeadChart.tasaDeSupervivenciaVivoMuerto", { alive, alivePct, dead, deadPct });
}

export default function AliveDeadChart({
	aliveDeadData,
	totalGames,
}: AliveDeadChartProps) {
	const C = useChartColors();
	const option: EChartsOption = {
		...chartBase(C),
		tooltip: {
			trigger: "item",
			formatter: (params: any) =>
				t("profile:aliveDeadChart.detalle", { name: params.name, count: params.value, percent: params.percent }),
			...chartTooltip(C),
		},
		legend: {
			top: "8%",
			left: "center",
			itemWidth: 10,
			itemHeight: 10,
			textStyle: {
				fontSize: FONT_SM,
				fontFamily: FONT,
				color: C.ink,
				fontWeight: 700,
			},
		},
		series: [
			{
				type: "pie",
				radius: ["45%", "70%"],
				center: ["50%", "80%"],
				startAngle: 180,
				endAngle: 360,
				label: {
					show: true,
					formatter: "{b}\n{d}%",
					fontSize: FONT_SM,
					fontFamily: FONT,
					fontWeight: 900,
					color: C.ink,
				},
				labelLine: { length: 10, length2: 8 },
				emphasis: { label: { fontSize: FONT_LG } },
				data: [
					{
						name: t("profile:aliveDeadChart.vivo"),
						value: aliveDeadData.alive,
						itemStyle: { color: C.navy },
					},
					{
						name: t("profile:aliveDeadChart.muerto"),
						value: aliveDeadData.dead,
						itemStyle: { color: C.red },
					},
				],
			},
		],
	};

	return (
		<div className={styles.chartBlock}>
			<p className={styles.chartTitle}>{t("profile:aliveDeadChart.tasaDeSupervivencia")}</p>
			<div className="sr-only">
				{aliveDeadDescription(
					aliveDeadData.alive,
					aliveDeadData.dead,
					totalGames,
				)}
			</div>
			<div aria-hidden="true">
				<Chart
					option={option}
					style={{ height: 220 }}
					opts={{ renderer: "svg" }}
				/>
			</div>
		</div>
	);
}

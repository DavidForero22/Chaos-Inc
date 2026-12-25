// src/components/profile/graphs/RadarChart.tsx
import Chart from "./Chart";
import type { EChartsOption } from "echarts";
import { FONT, FONT_SM, chartBase, chartTooltip, useChartColors } from "./chartTheme";
import styles from "../GraphsProfile.module.css";
import { t } from "../../../../i18n";

const radarLabels = () => [
	t("profile:radarChart.eje_1"),
	t("profile:radarChart.eje_2"),
	t("profile:radarChart.eje_3"),
	t("profile:radarChart.eje_4"),
	t("profile:radarChart.eje_5"),
];

interface RadarChartProps {
	basicStats: {
		damage: number;
		passives: number;
		cardsStolen: number;
		healing: number;
		dodgedAttacks: number;
	};
	radarData: number[];
	userName?: string | null;
}

function radarDescription(basicStats: RadarChartProps["basicStats"]) {
	return [
		t("profile:radarChart.danoInfligido", { damage: basicStats.damage }),
		t("profile:radarChart.pasivasEquipadas", { passives: basicStats.passives }),
		t("profile:radarChart.cartasRobadas", { cardsStolen: basicStats.cardsStolen }),
		t("profile:radarChart.curacionRealizada", { healing: basicStats.healing }),
		t("profile:radarChart.ataquesEsquivados", { dodgedAttacks: basicStats.dodgedAttacks }),
	].join(". ");
}

export default function RadarChart({
	basicStats,
	radarData,
	userName,
}: RadarChartProps) {
	const C = useChartColors();
	const option: EChartsOption = {
		...chartBase(C),
		tooltip: {
			trigger: "item",
			formatter: () => {
				const rows: [string, number][] = [
					[t("profile:radarChart.danoInfligido2"), basicStats.damage],
					[t("profile:radarChart.pasivasEquipadas2"), basicStats.passives],
					[t("profile:radarChart.cartasRobadas2"), basicStats.cardsStolen],
					[t("profile:radarChart.curacionRealizada2"), basicStats.healing],
					[t("profile:radarChart.ataquesEsquivados2"), basicStats.dodgedAttacks],
				];
				return rows
					.map(([label, val]) => `${label}: <b>${val}</b>`)
					.join("<br/>");
			},
			...chartTooltip(C),
		},
		radar: {
			indicator: radarLabels().map((name) => ({ name, max: 100 })),
			shape: "polygon",
			splitNumber: 4,
			radius: "60%",
			axisName: {
				color: C.ink,
				fontSize: FONT_SM,
				fontWeight: 900,
				fontFamily: FONT,
			},
			splitLine: { lineStyle: { color: C.line } },
			splitArea: {
				show: true,
				areaStyle: { color: C.bands },
			},
			axisLine: { lineStyle: { color: C.line } },
		},
		series: [
			{
				type: "radar",
				data: [
					{
						value: radarData,
						name: userName ?? "",
						areaStyle: { color: C.navyArea },
						lineStyle: { color: C.navy, width: 2 },
						itemStyle: { color: C.navy },
						symbol: "circle",
						symbolSize: 6,
						label: { show: false },
					},
				],
			},
		],
	};

	return (
		<div className={styles.chartBlock}>
			<p className={styles.chartTitle}>{t("profile:radarChart.perfilDeJugador")}</p>
			<div className="sr-only">{radarDescription(basicStats)}</div>
			<div aria-hidden="true">
				<Chart
					option={option}
					style={{ height: 260 }}
					opts={{ renderer: "svg" }}
				/>
			</div>
		</div>
	);
}

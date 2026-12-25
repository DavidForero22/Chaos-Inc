// src/components/profile/graphs/DoughnutChart.tsx
import Chart from "./Chart";
import type { EChartsOption } from "echarts";
import { FONT, FONT_LG, FONT_SM, chartBase, chartTooltip, useChartColors } from "./chartTheme";
import styles from "../GraphsProfile.module.css";
import { t } from "../../../../i18n";
import { ROLE_CONFIG, type DisplayableRole } from "../../../../data/game/roles";

const tr = (role: string) => (ROLE_CONFIG[role.toLowerCase() as DisplayableRole]?.label ?? role).toUpperCase();

interface DoughnutChartProps {
	roleDistribution: { role: string; count: number }[];
	totalGames: number;
}

function doughnutDescription(
	data: DoughnutChartProps["roleDistribution"],
	total: number,
) {
	if (data.length === 0) return t("profile:doughnutChart.sinDatosDeRolesJugados");
	return (
		t("profile:doughnutChart.distribucionDeRoles") +
		data
			.map((d) => {
				const pct = total > 0 ? ((d.count / total) * 100).toFixed(0) : 0;
				return t("profile:doughnutChart.partidas", { role: tr(d.role), count: d.count, pct });
			})
			.join("; ")
	);
}

export default function DoughnutChart({
	roleDistribution,
	totalGames,
}: DoughnutChartProps) {
	const C = useChartColors();
	const option: EChartsOption = {
		...chartBase(C),
		tooltip: {
			trigger: "item",
			formatter: (params: any) =>
				t("profile:doughnutChart.detalle", { name: params.name, count: params.value, percent: params.percent }),
			...chartTooltip(C),
		},
		legend: {
			orient: "horizontal",
			bottom: "0%",
			left: "center",
			itemWidth: 12,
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
				radius: ["35%", "60%"],
				center: ["50%", "45%"],
				label: {
					show: true,
					formatter: "{d}%",
					fontSize: FONT_SM,
					fontFamily: FONT,
					fontWeight: 900,
					color: C.ink,
				},
				labelLine: {
					length: 8,
					length2: 6,
				},
				emphasis: { label: { fontSize: FONT_LG } },
				data: roleDistribution.map(({ role, count }, i) => ({
					name: tr(role),
					value: count,
					itemStyle: { color: C.roles[i % C.roles.length] },
				})),
			},
		],
	};

	return (
		<div className={styles.chartBlock}>
			<p className={styles.chartTitle}>{t("profile:doughnutChart.rolesJugados")}</p>
			<div className="sr-only">
				{doughnutDescription(roleDistribution, totalGames)}
			</div>
			<div aria-hidden="true">
				<Chart
					option={option}
					style={{ height: 300 }}
					opts={{ renderer: "svg" }}
				/>
			</div>
		</div>
	);
}

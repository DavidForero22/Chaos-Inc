// src/components/profile/graphs/WinrateChart.tsx
import Chart from "./Chart";
import type { EChartsOption } from "echarts";
import { FONT, FONT_SM, FONT_XS, chartBase, chartTooltip, useChartColors } from "./chartTheme";
import styles from "../GraphsProfile.module.css";
import { t } from "../../../../i18n";
import { ROLE_CONFIG, type DisplayableRole } from "../../../../data/game/roles";

const tr = (role: string) => (ROLE_CONFIG[role.toLowerCase() as DisplayableRole]?.label ?? role).toUpperCase();

interface WinrateChartProps {
	winrateByRole: { role: string; winrate: number; total: number }[];
}

function winrateDescription(data: WinrateChartProps["winrateByRole"]) {
	if (data.length === 0) return t("profile:winrateChart.sinDatosDeEficaciaPorRol");
	return (
		t("profile:winrateChart.eficaciaPorRol") +
		data
			.map((d) => t("profile:winrateChart.enPartidas", { role: tr(d.role), winrate: d.winrate, total: d.total }))
			.join("; ")
	);
}

export default function WinrateChart({ winrateByRole }: WinrateChartProps) {
	const C = useChartColors();
	const option: EChartsOption = {
		...chartBase(C),
		tooltip: {
			trigger: "axis",
			axisPointer: { type: "shadow", shadowStyle: { color: C.pointer } },
			formatter: (params: any) => {
				const p = params[0];
				return t("profile:winrateChart.detalle", { name: p.name, value: p.value });
			},
			...chartTooltip(C),
		},
		grid: { top: 8, bottom: 36, left: 110, right: 70 },
		xAxis: {
			type: "value",
			max: 100,
			axisLabel: {
				formatter: "{value}%",
				fontSize: FONT_XS,
				fontFamily: FONT,
				color: C.muted,
			},
			splitLine: { lineStyle: { color: C.line } },
		},
		yAxis: {
			type: "category",
			data: winrateByRole.map((r) => tr(r.role)),
			axisLabel: {
				fontSize: FONT_SM,
				fontWeight: 900,
				fontFamily: FONT,
				color: C.ink,
				width: 100,
				overflow: "truncate",
			},
			axisTick: { show: false },
			axisLine: { show: false },
		},
		series: [
			{
				type: "bar",
				barMaxWidth: 22,
				data: winrateByRole.map((r, i) => ({
					value: r.winrate,
					label: {
						show: true,
						position: "right",
						formatter: t("profile:winrateChart.barra", { winrate: r.winrate, total: r.total }),
						fontSize: FONT_XS,
						fontFamily: FONT,
						fontWeight: 700,
						color: C.muted,
					},
					itemStyle: { color: C.roles[i % C.roles.length] },
				})),
			},
		],
	};

	return (
		<div className={styles.chartBlock}>
			<p className={styles.chartTitle}>{t("profile:winrateChart.eficaciaPorRol2")}</p>
			<div className="sr-only">{winrateDescription(winrateByRole)}</div>
			<div aria-hidden="true">
				<Chart
					option={option}
					style={{ height: Math.max(180, winrateByRole.length * 38 + 60) }}
					opts={{ renderer: "svg" }}
				/>
			</div>
		</div>
	);
}

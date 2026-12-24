// src/components/profile/stats/graphs/Chart.tsx
// ECharts entero pesa el doble: aquí solo se carga lo que usan las gráficas del perfil.
// Si una gráfica nueva usa otro tipo o componente, hay que añadirlo a echarts.use().

import type { ComponentProps } from "react";
import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart, PieChart, RadarChart } from "echarts/charts";
import { GridComponent, LegendComponent, RadarComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";

echarts.use([BarChart, PieChart, RadarChart, GridComponent, LegendComponent, RadarComponent, TooltipComponent, SVGRenderer]);

export default function Chart(props: Omit<ComponentProps<typeof ReactEChartsCore>, "echarts">) {
	return <ReactEChartsCore echarts={echarts} {...props} />;
}

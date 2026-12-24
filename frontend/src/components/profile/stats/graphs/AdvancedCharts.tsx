// src/components/profile/stats/graphs/AdvancedCharts.tsx

import type { useProfileStats } from "../../../../hooks/profile/useProfileStats.ts";
import styles from "../GraphsProfile.module.css";
import AliveDeadChart from "./AliveDeadChart";
import DoughnutChart from "./DoughnutChart";
import RadarChart from "./RadarChart";
import TopCardsChart from "./TopCardsChart";
import WinrateChart from "./WinrateChart";

interface AdvancedChartsProps {
	stats: ReturnType<typeof useProfileStats>;
	user: string | null | undefined;
}

export default function AdvancedCharts({ stats, user }: AdvancedChartsProps) {
	const { basicStats, radarData, roleDistribution, winrateByRole, topCards, aliveDeadData, totalGames } = stats;

	return (
		<>
			<div className={styles.chartsRow}>
				<RadarChart
					basicStats={basicStats}
					radarData={radarData}
					userName={user}
				/>
				<DoughnutChart
					roleDistribution={roleDistribution}
					totalGames={totalGames}
				/>
			</div>

			<div className={styles.chartsRow}>
				<WinrateChart winrateByRole={winrateByRole} />
				<AliveDeadChart
					aliveDeadData={aliveDeadData}
					totalGames={totalGames}
				/>
			</div>

			{topCards.length > 0 && (
				<div className={`${styles.chartBlock} ${styles.chartFull}`}>
					<TopCardsChart topCards={topCards} />
				</div>
			)}
		</>
	);
}

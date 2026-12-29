import { Link } from "react-router-dom";
import { useLeaderboard } from "../../hooks/leaderboard/useLeaderboard";
import { frameOf, Photo } from "../../components/character/Photo";
import LoadError from "../../components/ui/LoadError";
import PageTitle from "../../components/ui/PageTitle";
import { useAuthStore } from "../../store/auth/useAuthStore";
import {
	Skel,
	SkeletonRegion,
	SkeletonRows,
} from "../../components/ui/Skeleton/Skeleton";
import styles from "./Leaderboard.module.css";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";

// Separador de miles también en cifras de cuatro dígitos
const formatXp = (xp: number) => formatNumber(xp, { useGrouping: "always" });

// ─── PÁGINA PRINCIPAL ───
export default function LeaderboardPage() {
	const { users, isLoading, loadFailed, retry } = useLeaderboard();
	const myId = useAuthStore((state) => state.id);
	const isFramed = users.length > 0 && frameOf(users[0].look) !== "base";

	return (
		<div className="pb-6">
			<PageTitle
				title={t("common:leaderboardPage.losQueMasTragan")}
				kicker={t("common:leaderboardPage.cuadroDeMeritosLosInvitadosNo")}
			/>
			<p className={styles.intro}>{t("common:leaderboardPage.losEmpleadosMasDedicadosDeChaos")}</p>

			{/* Contenedor del Leaderboard */}
			<section aria-live="polite">
				{isLoading ? (
					<SkeletonRegion label={t("common:leaderboardPage.cargandoClasificacionDeEmpleados")}>
						<div className={styles.board}>
							<Skel w="100%" h={330} />
							<SkeletonRows rows={8} avatar cols={3} />
						</div>
					</SkeletonRegion>
				) : loadFailed ? (
					<LoadError title={t("common:leaderboardPage.noPodemosCargarLaClasificacion")} onRetry={retry} />
				) : users.length === 0 ? (
					<p className={styles.empty}>{t("common:leaderboardPage.aunNoHayExpedientesRegistradosEn")}</p>
				) : (
					<div className={styles.board}>
						{/* Nº 1: polaroid clavada en el corcho, o la foto con el marco que haya elegido */}
						<Link
							to={`/profile/${users[0].id}`}
							className={`${styles.polaroid} ${isFramed ? styles.framed : ""}`}
						>
							{!isFramed && <span className={styles.pin} aria-hidden="true" />}
							<Photo look={users[0].look} frame={isFramed ? "full" : "none"} className={styles.photo} />
							<span className={styles.polaroidText}>
								<span className={styles.polaroidKicker}>{t("common:leaderboardPage.empleadoDelMesPuesto1")}</span>
								<span className={styles.polaroidName}>
									{users[0].username}
								</span>
								<span className="ar-maquina">{t("common:leaderboardPage.nivelXp", { level: users[0].level, total_xp: formatXp(users[0].total_xp) })}</span>
							</span>
						</Link>

						{/* Resto: libro de méritos */}
						<ol className={styles.ledger} start={2}>
							<li className={styles.ledgerHead} aria-hidden="true">
								<span>{t("common:leaderboardPage.pto")}</span>
								<span>{t("common:leaderboardPage.empleado")}</span>
								<span>{t("common:leaderboardPage.nivel")}</span>
								<span>{t("common:leaderboardPage.xp")}</span>
							</li>
							{users.slice(1).map((user, index) => {
								const rank = index + 2;
								const isMe = myId !== null && String(user.id) === String(myId);

								return (
									<li key={user.id}>
										<Link
											to={`/profile/${user.id}`}
											className={`${styles.row} ${isMe ? styles.rowMe : ""}`}
										>
											<span className={styles.rank}>
												<span className="sr-only">{t("common:leaderboardPage.puesto")}{" "}</span>
												{rank}
											</span>
											<span className={styles.who}>
												<Photo look={user.look} className={styles.face} />
												<span className={styles.name}>
													{user.username}
													{isMe && t("common:leaderboardPage.tu")}
												</span>
											</span>
											<span className={`ar-maquina ${styles.num}`}>
												<span className="sr-only">{t("common:leaderboardPage.nivel")}{" "}</span>
												{user.level}
											</span>
											<span className={`ar-maquina ${styles.num}`}>
												<span className="sr-only">{t("common:leaderboardPage.experiencia")}{" "}</span>
												{formatXp(user.total_xp)}
											</span>
										</Link>
									</li>
								);
							})}
						</ol>
					</div>
				)}
			</section>
		</div>
	);
}

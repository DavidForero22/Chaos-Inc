import { Link } from "react-router-dom";
import { useLeaderboard } from "../../hooks/leaderboard/useLeaderboard";
import { LeaderboardAvatar } from "./LeaderboardAvatar";
import PageTitle from "../../components/ui/PageTitle";
import { useAuthStore } from "../../store/auth/useAuthStore";
import {
	Skel,
	SkeletonRegion,
	SkeletonRows,
} from "../../components/ui/Skeleton/Skeleton";
import styles from "./Leaderboard.module.css";

// Separador de miles con punto, también en cifras de cuatro dígitos
const formatXp = (xp: number) =>
	String(xp).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// ─── PÁGINA PRINCIPAL ───
export default function LeaderboardPage() {
	const { users, isLoading } = useLeaderboard();
	const myId = useAuthStore((state) => state.id);

	return (
		<main className="pb-6">
			<PageTitle
				title="Los que más tragan"
				kicker="Cuadro de méritos · Los invitados no constan"
			/>
			<p className={styles.intro}>
				Los empleados más dedicados de Chaos Inc. Asciende acumulando
				experiencia en las partidas y demuestra quién manda realmente en la
				oficina.
			</p>

			{/* Contenedor del Leaderboard */}
			<section aria-live="polite">
				{isLoading ? (
					<SkeletonRegion label="Cargando clasificación de empleados">
						<div className={styles.board}>
							<Skel w="100%" h={330} />
							<SkeletonRows rows={8} avatar cols={3} />
						</div>
					</SkeletonRegion>
				) : users.length === 0 ? (
					<p className={styles.empty}>
						Aún no hay expedientes registrados en la base de datos.
					</p>
				) : (
					<div className={styles.board}>
						{/* Nº 1: polaroid clavada en el corcho */}
						<Link
							to={`/profile/${users[0].id}`}
							className={styles.polaroid}
							aria-label={`Posición 1: ${users[0].username}, Nivel ${users[0].level}, ${users[0].total_xp} puntos de experiencia`}
							title={`Ver perfil de ${users[0].username}`}
						>
							<span className={styles.pin} aria-hidden="true" />
							<span aria-hidden="true" className={styles.frame}>
								<LeaderboardAvatar
									avatarUrl={users[0].avatar}
									username={users[0].username}
									large
								/>
							</span>
							<span aria-hidden="true" className={styles.polaroidText}>
								<span className={styles.polaroidKicker}>
									Empleado del mes · Puesto 1
								</span>
								<span className={styles.polaroidName}>
									{users[0].username}
								</span>
								<span className="ar-maquina">
									Nivel {users[0].level} · {formatXp(users[0].total_xp)} XP
								</span>
								<span className={`ar-boli ${styles.polaroidNote}`}>
									Imprescindible hasta nuevo aviso
								</span>
							</span>
							<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">
								Nº 1
							</span>
						</Link>

						{/* Resto: libro de méritos */}
						<ol className={styles.ledger} start={2}>
							<li className={styles.ledgerHead} aria-hidden="true">
								<span>Pto.</span>
								<span>Empleado</span>
								<span>Nivel</span>
								<span>XP</span>
							</li>
							{users.slice(1).map((user, index) => {
								const rank = index + 2;
								const isMe = myId !== null && String(user.id) === String(myId);

								return (
									<li key={user.id}>
										<Link
											to={`/profile/${user.id}`}
											className={`${styles.row} ${isMe ? styles.rowMe : ""}`}
											aria-label={`Posición ${rank}: ${user.username}${isMe ? " (tú)" : ""}, Nivel ${user.level}, ${user.total_xp} puntos de experiencia`}
											title={`Ver perfil de ${user.username}`}
										>
											<span aria-hidden="true" className={styles.rank}>
												{rank}
											</span>
											<span aria-hidden="true" className={styles.who}>
												<LeaderboardAvatar
													avatarUrl={user.avatar}
													username={user.username}
												/>
												<span className={styles.name}>
													{user.username}
													{isMe && " (tú)"}
												</span>
											</span>
											<span aria-hidden="true" className={`ar-maquina ${styles.num}`}>
												{user.level}
											</span>
											<span aria-hidden="true" className={`ar-maquina ${styles.num}`}>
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
		</main>
	);
}

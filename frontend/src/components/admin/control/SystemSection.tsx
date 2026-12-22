// src/components/admin/control/SystemSection.tsx
// Estado de los servicios con semáforos y herramientas de mantenimiento.

import { useState } from "react";
import { FaSync } from "react-icons/fa";
import api from "../../../api/axios";
import { apiError, useAdminResource } from "../../../hooks/admin/useAdminResource";
import { useToastStore } from "../../../store/ui/useToastStore";
import type { SystemStatus } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import { formatTime } from "./format";
import { Card, ErrorBox, Led, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

const LEVEL_TEXT = { ok: "Funciona", warn: "Revisar", down: "Caído" } as const;

export default function SystemSection() {
	const { data, loading, error, reload } = useAdminResource<SystemStatus>("/admin/system", { pollMs: 30000 });
	const showToast = useToastStore((st) => st.showToast);
	const [clearing, setClearing] = useState(false);

	const clearCache = async () => {
		setClearing(true);
		try {
			const res = await api.post("/admin/system/clear-cache", {}, { hideLoader: true } as any);
			showToast(res.data?.message ?? "Caché vaciada.", "success");
		} catch (e) {
			showToast(apiError(e), "danger");
		} finally {
			setClearing(false);
		}
	};

	const down = data?.services.filter((x) => x.level === "down").length ?? 0;
	const warn = data?.services.filter((x) => x.level === "warn").length ?? 0;

	return (
		<>
			<SectionHead
				title="Estado del sistema"
				kicker={data ? `Comprobado a las ${formatTime(data.checkedAt)} · se repite cada 30 s` : "Comprobando…"}
			>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => reload()}>
					<FaSync aria-hidden="true" /> Comprobar ahora
				</button>
			</SectionHead>

			{loading && !data ? (
				<SkeletonRegion label="Comprobando servicios">
					<Skel h={60} />
					<Skel h={280} />
				</SkeletonRegion>
			) : error && !data ? (
				<ErrorBox message={error} onRetry={() => reload()} />
			) : data ? (
				<>
					<div
						className={s.card}
						role="status"
						style={{
							borderLeft: `6px solid ${down ? "var(--ar-sello)" : warn ? "#c48a00" : "var(--ar-beca)"}`,
							display: "flex",
							alignItems: "center",
							gap: 12,
						}}
					>
						<Led level={down ? "down" : warn ? "warn" : "ok"} />
						<b style={{ fontFamily: "var(--ar-titulo)", fontSize: "1.15rem", textTransform: "uppercase" }}>
							{down ? `${down} servicio${down > 1 ? "s" : ""} caído${down > 1 ? "s" : ""}` : warn ? `${warn} aviso${warn > 1 ? "s" : ""}` : "Todo funciona"}
						</b>
						<span className={s.muted} style={{ marginLeft: "auto", fontFamily: "var(--ar-maquina)", fontSize: ".78rem" }}>
							{data.rooms.active} salas abiertas
						</span>
					</div>

					<div className={s.grid2}>
						<Card title="Servicios">
							<ul className={s.feed}>
								{data.services.map((x) => (
									<li key={x.id} style={{ gridTemplateColumns: "20px 1fr auto", alignItems: "center" }}>
										<Led level={x.level} />
										<span>
											<b>{x.label}</b>
											<span className={s.muted} style={{ display: "block", fontSize: ".82rem" }}>
												{x.detail}
											</span>
										</span>
										<span className={`${s.chip} ${x.level === "ok" ? s.ok : x.level === "warn" ? s.warn : s.bad}`}>{LEVEL_TEXT[x.level]}</span>
									</li>
								))}
							</ul>
						</Card>
						<div className={s.stack}>
							<Card title="Versión">
								<dl className={s.dl}>
									<dt>Entorno</dt>
									<dd>{data.app.env}</dd>
									<dt>Laravel</dt>
									<dd>{data.app.laravel}</dd>
									<dt>PHP</dt>
									<dd>{data.app.php}</dd>
									<dt>Depuración</dt>
									<dd className={data.app.debug && data.app.env === "production" ? s.bad : undefined}>
										{data.app.debug ? "Activada" : "Desactivada"}
										{data.app.debug && data.app.env === "production" ? " · apágala en producción" : ""}
									</dd>
								</dl>
							</Card>
							<Card title="Herramientas">
								<p className={s.dialogText} style={{ fontSize: ".88rem" }}>
									Las analíticas y las estadísticas de cartas se guardan unos minutos para ir rápido. Vacíalas si necesitas ver datos al momento.
								</p>
								<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={clearCache} disabled={clearing}>
									{clearing ? "Vaciando…" : "Vaciar caché de analíticas"}
								</button>
							</Card>
						</div>
					</div>
				</>
			) : null}
		</>
	);
}

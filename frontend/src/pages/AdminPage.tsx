// src/pages/AdminPage.tsx
// Sala de control: índice lateral agrupado y un apartado a la vista.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { IconType } from "react-icons";
import {
	FaBullhorn,
	FaChartBar,
	FaClipboardList,
	FaDoorOpen,
	FaGamepad,
	FaHeartbeat,
	FaHome,
	FaLayerGroup,
	FaShieldAlt,
	FaUsers,
} from "react-icons/fa";
import { useAuthStore } from "../store/auth/useAuthStore";
import PageTitle from "../components/ui/PageTitle";
import { ControlRoomCtx, type SectionId } from "../components/admin/control/context";
import s from "../components/admin/control/ControlRoom.module.css";
import api from "../api/axios";

import OverviewSection from "../components/admin/control/OverviewSection";
import AnalyticsSection from "../components/admin/control/AnalyticsSection";
import GamesSection from "../components/admin/control/GamesSection";
import ContentSection from "../components/admin/control/ContentSection";
import UsersSection from "../components/admin/control/UsersSection";
import LiveRoomsSection from "../components/admin/control/LiveRoomsSection";
import ModerationSection from "../components/admin/control/ModerationSection";
import AnnouncementsSection from "../components/admin/control/AnnouncementsSection";
import AuditSection from "../components/admin/control/AuditSection";
import SystemSection from "../components/admin/control/SystemSection";
import DossierPanel from "../components/admin/control/DossierPanel";

interface NavEntry {
	id: SectionId;
	label: string;
	icon: IconType;
}

const NAV: { group: string; items: NavEntry[] }[] = [
	{
		group: "Datos",
		items: [
			{ id: "overview", label: "Resumen", icon: FaHome },
			{ id: "analytics", label: "Analíticas", icon: FaChartBar },
			{ id: "games", label: "Partidas", icon: FaGamepad },
			{ id: "content", label: "Cartas y logros", icon: FaLayerGroup },
		],
	},
	{
		group: "Comunidad",
		items: [
			{ id: "users", label: "Usuarios", icon: FaUsers },
			{ id: "live", label: "Salas en vivo", icon: FaDoorOpen },
			{ id: "moderation", label: "Moderación", icon: FaShieldAlt },
		],
	},
	{
		group: "Sistema",
		items: [
			{ id: "announcements", label: "Avisos", icon: FaBullhorn },
			{ id: "log", label: "Registro", icon: FaClipboardList },
			{ id: "system", label: "Estado", icon: FaHeartbeat },
		],
	},
];

const IDS = NAV.flatMap((g) => g.items.map((i) => i.id));

interface Badges {
	live: number;
	moderation: number;
}

export default function AdminPage() {
	const { role, user } = useAuthStore();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const [dossierId, setDossierId] = useState<number | null>(null);
	const [badges, setBadges] = useState<Badges>({ live: 0, moderation: 0 });
	const [version, setVersion] = useState(0);

	const raw = params.get("s") as SectionId | null;
	const section: SectionId = raw && IDS.includes(raw) ? raw : "overview";

	useEffect(() => {
		if (!user || role !== "admin") navigate("/");
	}, [user, role, navigate]);

	// Contadores del índice: salas abiertas y asuntos pendientes
	const refreshBadges = useCallback(async () => {
		try {
			const [rooms, mod, reports] = await Promise.all([
				api.get("/admin/live-rooms", { hideLoader: true } as any),
				api.get("/admin/moderation", { hideLoader: true } as any),
				api.get("/admin/reports?status=pending", { hideLoader: true } as any),
			]);
			setBadges({
				live: rooms.data?.data?.length ?? 0,
				moderation:
					(mod.data?.names?.length ?? 0) +
					(mod.data?.avatars?.length ?? 0) +
					(reports.data?.meta?.total ?? 0),
			});
		} catch {
			/* Los contadores son orientativos: si fallan, se dejan como estaban */
		}
	}, []);

	useEffect(() => {
		refreshBadges();
		const id = window.setInterval(() => {
			if (!document.hidden) refreshBadges();
		}, 30000);
		return () => window.clearInterval(id);
	}, [refreshBadges]);

	const goTo = useCallback(
		(id: SectionId) => {
			setParams(id === "overview" ? {} : { s: id });
			window.scrollTo({ top: 0, behavior: "smooth" });
		},
		[setParams],
	);

	const ctx = useMemo(
		() => ({ openDossier: setDossierId, goTo, refreshBadges, changed: () => setVersion((v) => v + 1), version }),
		[goTo, refreshBadges, version],
	);

	const label = NAV.flatMap((g) => g.items).find((i) => i.id === section)?.label ?? "";

	return (
		<ControlRoomCtx.Provider value={ctx}>
			<main className="pb-10">
				<PageTitle title="Sala de control" kicker="Administración · Solo personal autorizado" />

				<div className={s.layout}>
					<nav className={s.nav} aria-label="Apartados de la administración">
						{NAV.map((g) => (
							<div key={g.group} style={{ display: "contents" }}>
								<div className={s.navGroup}>{g.group}</div>
								{g.items.map((item) => {
									const count = item.id === "live" ? badges.live : item.id === "moderation" ? badges.moderation : 0;
									const Icon = item.icon;
									return (
										<button
											key={item.id}
											type="button"
											className={s.navItem}
											aria-current={section === item.id ? "page" : undefined}
											onClick={() => goTo(item.id)}
										>
											<Icon aria-hidden="true" />
											{item.label}
											{count > 0 && (
												<span className={s.badge} aria-label={`${count} ${item.id === "live" ? "abiertas" : "pendientes"}`}>
													{count}
												</span>
											)}
										</button>
									);
								})}
							</div>
						))}
					</nav>

					<section className={s.content} aria-label={label}>
						{section === "overview" && <OverviewSection />}
						{section === "analytics" && <AnalyticsSection />}
						{section === "games" && <GamesSection />}
						{section === "content" && <ContentSection />}
						{section === "users" && <UsersSection />}
						{section === "live" && <LiveRoomsSection />}
						{section === "moderation" && <ModerationSection />}
						{section === "announcements" && <AnnouncementsSection />}
						{section === "log" && <AuditSection />}
						{section === "system" && <SystemSection />}
					</section>
				</div>

				{dossierId !== null && <DossierPanel userId={dossierId} onClose={() => setDossierId(null)} />}
			</main>
		</ControlRoomCtx.Provider>
	);
}

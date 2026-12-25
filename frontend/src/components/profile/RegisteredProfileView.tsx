// src/components/profile/RegisteredProfileView.tsx
// Accesibilidad comprobada: SI

import { useEffect, useRef } from "react";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useProfileStore } from "../../store/profile/useProfileStore.tsx";
import type { ProfileTab } from "../../store/profile/profileStoreTypes";
import styles from "./RegisteredProfileView.module.css";

import ProfileHeader from "./information/ProfileHeader";
import ProfileAchievements from "./information/ProfileAchievements";
import FriendList from "./information/FriendList";
import AccountPanel from "./information/AccountPanel";
import ProfileModals from "./information/ProfileModals";
import GraphsProfile from "./stats/GraphsProfile";
import GameHistory from "./history/GameHistory";
import { t } from "../../i18n/index.ts";

const TAB_LABELS: Record<ProfileTab, string> = {
	get achievements() { return t("profile:registeredProfileView.achievements"); },
	get friends() { return t("profile:registeredProfileView.friends"); },
	get stats() { return t("profile:registeredProfileView.stats"); },
	get history() { return t("profile:registeredProfileView.history"); },
	get account() { return t("profile:registeredProfileView.account"); },
};

export default function RegisteredProfileView() {
	// ── Store del perfil ──
	const activeTab = useProfileStore((s) => s.activeTab);
	const setActiveTab = useProfileStore((s) => s.setActiveTab);
	const notMyProfile = useProfileStore((s) => s.notMyProfile);
	const userRecord = useProfileStore((s) => s.userRecord);
	const games = useProfileStore((s) => s.games);
	const pendingReceivedCount = useProfileStore((s) => s.pendingReceived.length);

	// ── Auth store ──
	const { user: myUser } = useAuthStore();
	const displayUser = notMyProfile ? userRecord?.username : myUser;

	// La pestaña «Cuenta» solo existe en el perfil propio
	const tabs: ProfileTab[] = notMyProfile
		? ["achievements", "friends", "stats", "history"]
		: ["achievements", "friends", "stats", "history", "account"];

	const tabRefs = useRef<Partial<Record<ProfileTab, HTMLButtonElement | null>>>(
		{},
	);

	// Si se cambia de perfil propio a ajeno con «Cuenta» abierta
	useEffect(() => {
		if (!tabs.includes(activeTab)) setActiveTab("achievements");
	}, [notMyProfile]); // eslint-disable-line react-hooks/exhaustive-deps

	const selectTab = (tab: ProfileTab, focus = false) => {
		setActiveTab(tab);
		if (focus) tabRefs.current[tab]?.focus();
	};

	const handleTabKeyDown = (e: React.KeyboardEvent, tab: ProfileTab) => {
		const index = tabs.indexOf(tab);
		let next: ProfileTab | null = null;
		if (e.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
		else if (e.key === "ArrowLeft")
			next = tabs[(index - 1 + tabs.length) % tabs.length];
		else if (e.key === "Home") next = tabs[0];
		else if (e.key === "End") next = tabs[tabs.length - 1];
		if (next) {
			e.preventDefault();
			selectTab(next, true);
		}
	};

	return (
		<div
			className={styles.profile}
			aria-label={notMyProfile ? t("profile:registeredProfileView.perfilDe", { displayUser }) : t("profile:registeredProfileView.miPerfil")}
		>
			<ProfileHeader />

			<div className={styles.tabs} role="tablist" aria-label={t("profile:registeredProfileView.seccionesDelPerfil")}>
				{tabs.map((tab) => (
					<button
						key={tab}
						ref={(el) => {
							tabRefs.current[tab] = el;
						}}
						type="button"
						role="tab"
						id={`tab-${tab}`}
						aria-selected={activeTab === tab}
						aria-controls={`panel-${tab}`}
						tabIndex={activeTab === tab ? 0 : -1}
						className={styles.tab}
						onClick={() => selectTab(tab)}
						onKeyDown={(e) => handleTabKeyDown(e, tab)}
					>
						{TAB_LABELS[tab]}
						{tab === "friends" && !notMyProfile && pendingReceivedCount > 0 && (
							<span className={styles.badge}>
								{pendingReceivedCount}
								<span className="sr-only">{" "}{t("profile:registeredProfileView.solicitudesPendientes")}</span>
							</span>
						)}
					</button>
				))}
			</div>

			<div className={styles.folder}>
				{tabs.map((tab) => (
					<div
						key={tab}
						id={`panel-${tab}`}
						role="tabpanel"
						aria-labelledby={`tab-${tab}`}
						hidden={activeTab !== tab}
						tabIndex={0}
						className={styles.panel}
					>
						{activeTab === tab && tab === "achievements" && (
							<ProfileAchievements
								userAchievements={userRecord?.achievements || []}
							/>
						)}
						{activeTab === tab && tab === "friends" && (
							<FriendList friends={userRecord?.friends || []} />
						)}
						{activeTab === tab && tab === "stats" && (
							<GraphsProfile games={games} user={displayUser} />
						)}
						{activeTab === tab && tab === "history" && (
							<GameHistory games={games} user={displayUser} />
						)}
						{activeTab === tab && tab === "account" && <AccountPanel />}
					</div>
				))}
			</div>

			<ProfileModals />
		</div>
	);
}

import { createContext, useContext, useRef, useEffect, useMemo } from "react";
import { createStore, useStore, type StoreApi } from "zustand";
import type { GameRecord } from "../../types/api";
import type {
	FriendRequest,
	FriendSummary,
	UserRecord,
} from "../../types/user";
import type { ProfileStore } from "./profileStoreTypes";
import { createProfileActions } from "./profileStoreActions";

// ---------- Contexto ----------
const ProfileStoreContext = createContext<StoreApi<ProfileStore> | null>(null);

// ---------- Provider ----------
interface ProfileProviderProps {
	userId: number | null;
	notMyProfile: boolean;
	games: GameRecord[];
	userRecord: UserRecord | null;
	pendingReceived?: FriendRequest[];
	pendingSent?: FriendRequest[];
	friendsLoading?: boolean;
	friendsFailed?: boolean;
	myFriends?: FriendSummary[];
	onLogout?: () => void;
	onDeleteAccount?: () => void;
	onUpdateProfile?: (data: any) => Promise<void>;
	refreshProfile: () => void;
	children: React.ReactNode;
}

export function ProfileProvider({
	userId,
	notMyProfile,
	games,
	userRecord,
	pendingReceived = [],
	pendingSent = [],
	friendsLoading = false,
	friendsFailed = false,
	myFriends = [],
	onLogout,
	onDeleteAccount,
	onUpdateProfile,
	refreshProfile,
	children,
}: ProfileProviderProps) {
	const storeRef = useRef<StoreApi<ProfileStore> | null>(null);

	const isFriend = useMemo(() => {
		if (!userId || notMyProfile === false) return false;
		return myFriends.some((friend) => friend.id === userId);
	}, [userId, notMyProfile, myFriends]);

	if (!storeRef.current) {
		storeRef.current = createStore<ProfileStore>((set, get) => ({
			userId,
			notMyProfile,
			games,
			userRecord,
			pendingReceived,
			pendingSent,
			friendsLoading,
			friendsFailed,
			isFriend,
			activeTab: "achievements",
			showUnlinkModal: false,
			showFriendRequestsModal: false,
			showRemoveFriendModal: false,
			showForcePasswordModal: false,
			providerToUnlink: null,
			unlinkPassword: "",
			unlinkPasswordError: "",
			isSendingRequest: false,
			showGalleryModal: false,
			onLogout,
			onDeleteAccount,
			onUpdateProfile,
			refreshProfile,
			...(createProfileActions(set, get) as any),
		}));
	}

	useEffect(() => {
		if (storeRef.current) {
			storeRef.current.setState({
				userId,
				notMyProfile,
				games,
				userRecord,
				pendingReceived,
				pendingSent,
				friendsLoading,
				friendsFailed,
				isFriend,
				onLogout,
				onDeleteAccount,
				onUpdateProfile,
				refreshProfile,
			});
		}
	}, [
		userId,
		notMyProfile,
		games,
		userRecord,
		pendingReceived,
		pendingSent,
		friendsLoading,
		friendsFailed,
		isFriend,
		onLogout,
		onDeleteAccount,
		onUpdateProfile,
		refreshProfile,
	]);

	return (
		<ProfileStoreContext.Provider value={storeRef.current}>
			{children}
		</ProfileStoreContext.Provider>
	);
}

export function useProfileStore<T>(selector: (state: ProfileStore) => T): T {
	const store = useContext(ProfileStoreContext);
	if (!store)
		throw new Error("useProfileStore debe usarse dentro de ProfileProvider");
	return useStore(store, selector);
}

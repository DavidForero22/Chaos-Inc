import type { GameRecord } from "../../types/api";
import type { UserRecord, FriendRequest } from "../../types/user";

export type ProfileTab =
	| "achievements"
	| "friends"
	| "stats"
	| "history"
	| "account";

export interface ProfilePageState {
	userId: number | null;
	notMyProfile: boolean;
	games: GameRecord[];
	userRecord: UserRecord | null;

	activeTab: ProfileTab;

	showUnlinkModal: boolean;
	showFriendRequestsModal: boolean;
	showRemoveFriendModal: boolean;
	showForcePasswordModal: boolean;
	providerToUnlink: string | null;
	unlinkPassword: string;
	unlinkPasswordError: string;

	pendingReceived: FriendRequest[];
	pendingSent: FriendRequest[];
	friendsLoading: boolean;
	/** No se han podido cargar las solicitudes de amistad */
	friendsFailed: boolean;
	isSendingRequest: boolean;
	isFriend: boolean;

	showGalleryModal: boolean;

	onLogout?: () => void;
	onDeleteAccount?: () => void;
	onUpdateProfile?: (data: any) => Promise<void>;
	refreshProfile: () => void;
}

export interface ProfilePageActions {
	setActiveTab: (tab: ProfilePageState["activeTab"]) => void;
	setShowUnlinkModal: (v: boolean) => void;
	setShowFriendRequestsModal: (v: boolean) => void;
	setShowRemoveFriendModal: (v: boolean) => void;
	setShowForcePasswordModal: (v: boolean) => void;
	setProviderToUnlink: (p: string | null) => void;
	setUnlinkPassword: (p: string) => void;
	setUnlinkPasswordError: (e: string) => void;

	handleProviderClick: (provider: string, isLinked: boolean) => void;
	confirmUnlink: () => Promise<void>;
	closeForcePasswordModal: () => void;

	loadFriendRequests: () => Promise<void>;
	sendFriendRequest: () => Promise<void>;
	/** Las tres piden el número del otro jugador, no el de la solicitud */
	acceptRequest: (otherUserId: number) => Promise<void>;
	rejectRequest: (otherUserId: number) => Promise<void>;
	cancelRequest: (otherUserId: number) => Promise<void>;
	removeFriend: (friendId: number) => Promise<void>;

	setShowGalleryModal: (v: boolean) => void;
}

export type ProfileStore = ProfilePageState & ProfilePageActions;

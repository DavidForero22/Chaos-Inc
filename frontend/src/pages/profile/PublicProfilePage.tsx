// src/pages/PublicProfilePage.tsx
// Accesibilidad comprobada: SI

import { useParams, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useUserProfileData } from "../../hooks/profile/useUserProfileData";
import RegisteredProfileView from "../../components/profile/RegisteredProfileView";
import GuestProfileView from "../../components/profile/GuestProfileView";
import GuestNotAvailableView from "../../components/profile/GuestNotAvailableView";
import AccountRequiredPage from "../errors/AccountRequiredPage";
import api from "../../api/axios";
import LoadError from "../../components/ui/LoadError";
import PageTitle from "../../components/ui/PageTitle";
import { useToastStore } from "../../store/ui/useToastStore";
import { ProfileSkeleton } from "../../components/profile/ProfileSkeleton";
import { ProfileProvider } from "../../store/profile/useProfileStore";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../hooks/auth/useAuth";
import { useFriends } from "../../hooks/auth/useFriends";
import { t } from "../../i18n";

/** Con key, al pasar de un perfil a otro no se ve el anterior mientras carga el nuevo */
export default function PublicProfilePage() {
	const { userId } = useParams<{ userId: string }>();
	return <PublicProfile key={userId} userId={userId} />;
}

function PublicProfile({ userId }: { userId: string | undefined }) {
	const { id: myId, logout, isGuest, setAuth } = useAuthStore();
	const navigate = useNavigate();
	const { updateProfile } = useAuth();
	const isDeleting = useRef(false);

	// ¿Es mi perfil o el de otro?
	const isMe = String(myId) === userId;

	const [refreshKey, setRefreshKey] = useState(0);
	const {
		games,
		profileUser,
		loading,
		loadFailed,
		refreshUserData,
		pendingReceived,
		pendingSent,
		friendsLoading,
		friendsFailed,
	} = useUserProfileData(userId, refreshKey);

	const { friends: myFriends, fetchFriends } = useFriends();

	useEffect(() => {
		if (myId) {
			fetchFriends();
		}
	}, [myId, fetchFriends]);

	const refreshProfile = useCallback(async () => {
		if (isMe && myId) {
			try {
				const response = await api.get(`/users/${myId}`, { hideLoader: true } as any);
				const updatedUser = response.data.data ?? response.data;

				setAuth(
					updatedUser.id,
					updatedUser.username,
					updatedUser.look,
					updatedUser.isGuest,
					updatedUser.role,
					updatedUser.socialAccounts,
					updatedUser.joinedAt,
					updatedUser.achievements,
				);
			} catch (error) {
				console.error("Error refreshing auth store:", error);
			}
		}

		setRefreshKey((prev) => prev + 1);
	}, [isMe, myId, setAuth]);

	const handleLogout = async () => {
		try {
			await api.post("/logout");
		} catch {
			// Aunque el servidor no responda, aquí se cierra la sesión igualmente
		}
		logout();
		navigate("/");
	};

	if (myId == null) {
		return <AccountRequiredPage />;
	}

	if (isGuest && isMe) {
		return <GuestProfileView onLogout={handleLogout} />;
	}

	if (loading) {
		return (
			<ProfileSkeleton />
		);
	}

	if (loadFailed) {
		return (
			<div className="pb-6">
				<PageTitle title={t("profile:publicProfilePage.perfil")} />
				<LoadError title={t("profile:publicProfilePage.noPodemosCargarEstePerfil")} onRetry={refreshUserData} />
			</div>
		);
	}

	// Si el perfil cargado es de un invitado y no soy yo
	if (profileUser?.isGuest && !isMe) {
		return <GuestNotAvailableView username={profileUser.username} />;
	}

	const handleDeleteAccount = async () => {
		if (!myId || isDeleting.current) return;
		isDeleting.current = true;
		try {
			await api.delete(`/users/${myId}`);
			logout();
			navigate("/");
		} catch (e: any) {
			useToastStore
				.getState()
				.showToast(e.response?.data?.message || t("profile:publicProfilePage.noHemosPodidoBorrarTuCuenta"), "danger");
		} finally {
			isDeleting.current = false;
		}
	};

	const handleUpdateProfile = async (data: any) => {
		await updateProfile(data);
		refreshProfile();
	};

	return (
		<div>
			<ProfileProvider
				userId={Number(userId)}
				notMyProfile={!isMe}
				games={games}
				userRecord={profileUser}
				pendingReceived={pendingReceived}
				pendingSent={pendingSent}
				friendsLoading={friendsLoading}
				friendsFailed={friendsFailed}
				myFriends={myFriends}
				onLogout={isMe ? handleLogout : undefined}
				onDeleteAccount={isMe ? handleDeleteAccount : undefined}
				onUpdateProfile={isMe ? handleUpdateProfile : undefined}
				refreshProfile={refreshProfile}
			>
				<RegisteredProfileView />
			</ProfileProvider>
		</div>
	);
}

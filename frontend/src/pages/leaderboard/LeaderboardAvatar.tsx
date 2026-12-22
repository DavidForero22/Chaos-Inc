import { useState } from "react";
import { getFullAvatarUrl } from "../../utils/avatar";
import styles from "./Leaderboard.module.css";

export function LeaderboardAvatar({
	avatarUrl,
	username,
	large = false,
}: {
	avatarUrl: string | null;
	username: string;
	large?: boolean;
}) {
	const [avatarError, setAvatarError] = useState(false);

	const fullSrc = getFullAvatarUrl(avatarUrl);
	const showAvatar = !!fullSrc && !avatarError;
	const initials = username.substring(0, 2).toUpperCase();

	return (
		<div className={`${styles.avatar} ${large ? styles.avatarLarge : ""}`}>
			{showAvatar ? (
				<img
					src={fullSrc}
					alt=""
					onError={() => setAvatarError(true)}
					referrerPolicy="no-referrer"
				/>
			) : (
				<span aria-hidden="true">{initials}</span>
			)}
		</div>
	);
}

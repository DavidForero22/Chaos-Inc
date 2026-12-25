// src/components/how-to-play/RolesAndObjectives.tsx

import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

interface RoleCardProps {
	role: string;
	objective: string;
	description: string;
	colorTheme: "yellow" | "blue" | "red" | "green";
	shortName: string;
	iconName: "boss" | "intern" | "secretary" | "union";
}

function RoleCard({
	role,
	objective,
	description,
	colorTheme,
	iconName,
}: RoleCardProps) {
	const themeStyles = {
		yellow: {
			bg: "bg-yellow-50",
			borderLeft: "border-yellow-600",
			borderImg: "border-yellow-600",
			textTitle: "text-yellow-800",
		},
		blue: {
			bg: "bg-blue-50",
			borderLeft: "border-blue-600",
			borderImg: "border-blue-600",
			textTitle: "text-blue-800",
		},
		red: {
			bg: "bg-red-50",
			borderLeft: "border-red-600",
			borderImg: "border-red-600",
			textTitle: "text-red-800",
		},
		green: {
			bg: "bg-green-50",
			borderLeft: "border-green-600",
			borderImg: "border-green-600",
			textTitle: "text-green-800",
		},
	};

	const roleIcons: Record<string, string> = {
		boss: "/roles/boss_icon.webp",
		intern: "/roles/intern_icon.webp",
		secretary: "/roles/secretary_icon.webp",
		union: "/roles/union_icon.webp",
	};

	const currentTheme = themeStyles[colorTheme];

	return (
		<article
			className={`flex flex-col sm:flex-row items-start sm:items-center p-5 ${currentTheme.bg} border-l-8 ${currentTheme.borderLeft} rounded-lg shadow-sm gap-6 sm:gap-8 mt-6`}
		>
			<div className="relative w-24 h-24 shrink-0 mx-auto sm:mx-0">
				<div
					className={`absolute inset-0 bg-white rounded-full border-4 ${currentTheme.borderImg} shadow-inner`}
				></div>

				<img
					src={roleIcons[iconName]}
					alt={role}
					width={128}
					height={128}
					loading="lazy"
					className="absolute z-10 w-32 h-32 max-w-25 object-contain -top-6  drop-shadow-xl transition-transform duration-300"
				/>
			</div>

			<div className="flex-1 text-center sm:text-left">
				<h3
					className={`text-2xl font-black ${currentTheme.textTitle} mb-2 uppercase tracking-wide drop-shadow-sm`}
				>
					{role}
				</h3>
				<p className="text-gray-900 font-bold mb-2 text-lg leading-tight">{t("guide:rolesAndObjectives.objetivo", { objective })}</p>
				<p className="text-gray-700 text-base leading-snug">{description}</p>
			</div>
		</article>
	);
}

export default function RolesAndObjectives() {
	return (
		<section aria-labelledby="roles-title">
			<h2 id="roles-title" className="text-2xl font-bold mb-4 text-gray-800">{t("guide:rolesAndObjectives.n2RolesYObjetivos")}</h2>
			<p className="mb-8 text-gray-700"><RichText text="guide:rolesAndObjectives.laPartidaSeBasaEnLa" parts={[<strong />]} /></p>
			<div className="space-y-8 sm:space-y-5">
				<RoleCard
					role={t("guide:rolesAndObjectives.jefe")}
					shortName={t("guide:rolesAndObjectives.jefe")}
					iconName="boss"
					colorTheme="yellow"
					objective={t("guide:rolesAndObjectives.eliminarATodosLosSindicalistasY")}
					description={t("guide:rolesAndObjectives.elCeoDeLaEmpresaOswaldo")}
				/>

				<RoleCard
					role={t("guide:rolesAndObjectives.secretario")}
					shortName={t("guide:rolesAndObjectives.secr")}
					iconName="secretary"
					colorTheme="blue"
					objective={t("guide:rolesAndObjectives.protegerAlJefe")}
					description={t("guide:rolesAndObjectives.elLacayoDelJefeGusiBaboncia")}
				/>

				<RoleCard
					role={t("guide:rolesAndObjectives.sindicato")}
					shortName={t("guide:rolesAndObjectives.sind")}
					iconName="union"
					colorTheme="red"
					objective={t("guide:rolesAndObjectives.eliminarAlJefe")}
					description={t("guide:rolesAndObjectives.defensoresDeLosDerechosDeLos")}
				/>

				<RoleCard
					role={t("guide:rolesAndObjectives.becaria")}
					shortName={t("guide:rolesAndObjectives.bec")}
					iconName="intern"
					colorTheme="green"
					objective={t("guide:rolesAndObjectives.serElUnicoSuperviviente")}
					description={t("guide:rolesAndObjectives.laNovataDeLaOficinaPetrana")}
				/>
			</div>{" "}
		</section>
	);
}

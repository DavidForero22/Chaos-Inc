// src/components/admin/users/AchievementAlbum.tsx
// Álbum de logros de una cuenta: se pulsa una foto para darlo o quitarlo.

import { useState } from "react";
import { FaCheck, FaLock, FaMinus, FaPlus, FaSearch } from "react-icons/fa";
import { ACH_LABELS, ACTIVE_ACHIEVEMENTS, achState, type AchState, type UserDraft } from "./userChanges";
import s from "./EditUserModal.module.css";

const STATE_ICONS: Record<AchState, typeof FaCheck> = { unlocked: FaCheck, locked: FaLock, grant: FaPlus, revoke: FaMinus };
const STATES = Object.keys(ACH_LABELS) as AchState[];

/** Sin tildes ni mayúsculas, para que «dia» encuentre «Día» */
const plain = (t: string) =>
	t
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.toLowerCase();

export default function AchievementAlbum({ base, draft, onToggle }: { base: UserDraft; draft: UserDraft; onToggle: (id: string) => void }) {
	const [filter, setFilter] = useState<AchState | "all">("all");
	const [search, setSearch] = useState("");
	const [focusId, setFocusId] = useState<string | null>(null);

	const items = ACTIVE_ACHIEVEMENTS.map((a) => ({ ...a, state: achState(a.id, base, draft) }));
	const visible = items.filter((a) => (filter === "all" || a.state === filter) && plain(a.title).includes(plain(search.trim())));
	const focused = items.find((a) => a.id === focusId);

	const toggle = (id: string) => {
		setFocusId(id);
		// Con un filtro puesto la foto desaparecería al cambiar de estado
		setFilter("all");
		onToggle(id);
	};

	return (
		<div className={s.album}>
			<div className={s.albumTools}>
				<div className={s.filters} role="group" aria-label="Filtrar logros">
					<button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
						Todos {items.length}
					</button>
					{STATES.map((st) => (
						<button key={st} type="button" aria-pressed={filter === st} onClick={() => setFilter(st)}>
							<i className={s[`dot_${st}`]} aria-hidden="true" />
							{ACH_LABELS[st].many} {items.filter((a) => a.state === st).length}
						</button>
					))}
				</div>
				<div className={s.search}>
					<FaSearch aria-hidden="true" />
					<input
						type="search"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						// Intro aquí no debe enviar el formulario
						onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
						placeholder="Buscar un logro"
						aria-label="Buscar un logro"
					/>
				</div>
			</div>

			<div className={s.grid}>
				{visible.map((a) => {
					const Icon = STATE_ICONS[a.state];
					const pending = a.state === "grant" || a.state === "revoke";
					return (
						<button
							key={a.id}
							type="button"
							className={`${s.tile} ${s[a.state]}`}
							aria-label={`${a.title}. ${ACH_LABELS[a.state].one}`}
							onClick={() => toggle(a.id)}
							onMouseEnter={() => setFocusId(a.id)}
							onFocus={() => setFocusId(a.id)}
						>
							<span className={s.photo}>
								<img src={a.image} alt="" loading="lazy" />
								<span className={s.badge}>
									<Icon aria-hidden="true" />
								</span>
							</span>
							<span>
								{a.title}
								{pending && <b>{ACH_LABELS[a.state].one}</b>}
							</span>
						</button>
					);
				})}
				{visible.length === 0 && <p className={s.none}>No hay logros que mostrar.</p>}
			</div>

			<p className={s.detail}>
				{focused ? (
					<>
						<b>{focused.title}</b> · {ACH_LABELS[focused.state].one}
						<br />
						{focused.technicalDescription}
					</>
				) : (
					"Pulsa un logro para darlo o quitarlo. No se aplica hasta que guardes."
				)}
			</p>
		</div>
	);
}

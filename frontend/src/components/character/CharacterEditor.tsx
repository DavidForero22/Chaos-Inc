// src/components/character/CharacterEditor.tsx
// El Probador: el personaje siempre a la vista y sus piezas en pestañas. En móvil ocupa
// toda la pantalla; en ordenador es una ventana con el personaje a la izquierda.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaArrowLeft, FaLock, FaTimes } from "react-icons/fa";
import api from "../../api/axios";
import { ACHIEVEMENTS } from "../../data/app/achievements";
import { useDialogFocus } from "../../hooks/ui/useDialogFocus";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useRoomStore } from "../../store/room/useRoomStore";
import { useToastStore } from "../../store/ui/useToastStore";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore";
import { Character, type CharacterView } from "./Character";
import { Photo } from "./Photo";
import { canWear, costsCoins, labelOf, levelOf, lockOf, optionsOf, randomLook, sameLook, toLook, type CharacterLook, type Piece } from "./pieces";
import styles from "./CharacterEditor.module.css";
import { t } from "../../i18n";

/** Pestañas. Las piezas sin encuadre son muestras de color, y las de «photo» se enseñan en la foto */
const TABS: { name: string; rows: { piece: Piece; label: string; view?: CharacterView | "photo" }[] }[] = [
	{ get name() { return t("character:characterEditor.1_name"); }, rows: [{ piece: "gender", get label() { return t("character:characterEditor.1_rows_1_label"); }, view: "outfit" }] },
	{ get name() { return t("character:characterEditor.2_name"); }, rows: [{ piece: "head", get label() { return t("character:characterEditor.2_rows_1_label"); }, view: "face" }, { piece: "skin", get label() { return t("character:characterEditor.2_rows_2_label"); } }] },
	{ get name() { return t("character:characterEditor.3_name"); }, rows: [{ piece: "hair", get label() { return t("character:characterEditor.3_rows_1_label"); }, view: "hat" }, { piece: "tint", get label() { return t("character:characterEditor.3_rows_2_label"); } }] },
	{ get name() { return t("character:characterEditor.4_name"); }, rows: [{ piece: "facial", get label() { return t("character:characterEditor.4_rows_1_label"); }, view: "face" }] },
	{ get name() { return t("character:characterEditor.5_name"); }, rows: [{ piece: "outfit", get label() { return t("character:characterEditor.5_rows_1_label"); }, view: "outfit" }, { piece: "color", get label() { return t("character:characterEditor.5_rows_2_label"); } }] },
	{ get name() { return t("character:characterEditor.6_name"); }, rows: [{ piece: "glasses", get label() { return t("character:characterEditor.6_rows_1_label"); }, view: "face" }] },
	{ get name() { return t("character:characterEditor.7_name"); }, rows: [{ piece: "hat", get label() { return t("character:characterEditor.7_rows_1_label"); }, view: "hat" }] },
	{ get name() { return t("character:characterEditor.8_name"); }, rows: [{ piece: "mood", get label() { return t("character:characterEditor.8_rows_1_label"); }, view: "face" }] },
	{ get name() { return t("character:characterEditor.9_name"); }, rows: [{ piece: "backdrop", get label() { return t("character:characterEditor.9_rows_1_label"); }, view: "photo" }] },
	{ get name() { return t("character:characterEditor.10_name"); }, rows: [{ piece: "frame", get label() { return t("character:characterEditor.10_rows_1_label"); }, view: "photo" }] },
];

/** Lo que enseña la miniatura de una opción, sin complementos que tapen lo que se elige */
function preview(look: CharacterLook, piece: Piece, value: string): CharacterLook {
	const hidesGlasses = piece === "facial" || piece === "head" || piece === "mood" || (piece === "hair" && (look.glasses === "pasamontanas" || look.glasses === "espectro"));
	return {
		...look,
		mood: "neutral",
		hat: "nada",
		glasses: hidesGlasses ? "nada" : look.glasses,
		// La barba larga llega al pecho y taparía la ropa
		facial: piece === "outfit" ? "nada" : look.facial,
		[piece]: value,
	};
}

/** Cómo se consigue una pieza bloqueada */
function howToUnlock(piece: Piece, value: string, isGuest: boolean) {
	if (costsCoins(piece, value)) return t("character:characterEditor.seCompraraConMonedas");
	const lock = lockOf(piece, value), level = levelOf(piece, value);
	const achievement = ACHIEVEMENTS.find((a) => a.id === lock);
	const goals: Record<string, string> = { win: t("character:characterEditor.ganaUnaPartidaConCualquierRol"), platinum: t("character:characterEditor.consigueElPlatinoTodosLosLogros") };
	const how = (level && t("character:characterEditor.llegaAlNivel", { level })) ?? goals[lock ?? ""] ?? (achievement && t("character:characterEditor.logro", { title: achievement.title, technicalDescription: achievement.technicalDescription }));
	return `${how ?? t("character:characterEditor.todaviaNoSePuedeConseguir")}${isGuest ? t("character:characterEditor.losInvitadosNoGuardanSuProgreso") : ""}`;
}

const Coin = () => (
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="10" fill="#f2b829" stroke="#14100f" strokeWidth="2.4" />
		<circle cx="12" cy="12" r="6" fill="#ffdf7a" />
		<path d="M12 8.5V15.5" stroke="#14100f" strokeWidth="3" strokeLinecap="round" />
	</svg>
);

/** Lo que tarda la ventana en salir; coincide con la animación del CSS */
const EXIT_MS = 260;

const Dice = ({ rolls }: { rolls: number }) => (
	// Con otra clave se dibuja de nuevo y vuelve a rodar en cada tirada
	<svg key={rolls} className={rolls ? styles.rolling : undefined} viewBox="0 0 24 24" aria-hidden="true">
		<rect x="2" y="2" width="20" height="20" rx="5" fill="#fff" stroke="currentColor" strokeWidth="2.4" />
		{[[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]].map(([x, y]) => (
			<circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" fill="currentColor" />
		))}
	</svg>
);

export default function CharacterEditor({ onClose }: { onClose: () => void }) {
	const myId = useAuthStore((s) => s.id);
	const [saved] = useState(() => toLook(useAuthStore.getState().look));
	const [look, setLook] = useState(saved);
	const [past, setPast] = useState<CharacterLook[]>([]);
	const [tab, setTab] = useState(0);
	const [status, setStatus] = useState<"editing" | "leaving" | "saving">("editing");
	const [rolls, setRolls] = useState(0);
	const [closing, setClosing] = useState(false);
	const isGuest = useAuthStore((s) => s.isGuest);
	/** Piezas especiales ganadas. Con null no se ha podido saber: no se bloquea nada y decide el servidor al guardar */
	const [unlocked, setUnlocked] = useState<string[] | null>([]);
	const [asked, setAsked] = useState<{ piece: Piece; value: string } | null>(null);
	const isLocked = (piece: Piece, value: string) => saved[piece] !== value && (costsCoins(piece, value) || (unlocked !== null && !canWear(piece, value, unlocked)));
	const boxRef = useRef<HTMLDivElement>(null);
	const askRef = useRef<HTMLDivElement>(null);
	const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

	useEffect(() => {
		let active = true;
		api
			.get("/me/pieces", { hideLoader: true } as any)
			.then((res) => active && setUnlocked(res.data?.unlocked ?? null))
			.catch(() => active && setUnlocked(null));
		return () => {
			active = false;
		};
	}, []);

	const isAsking = status === "leaving";
	useDialogFocus(boxRef, !isAsking);

	/** Sale con su animación y después se desmonta */
	const close = () => setClosing(true);
	const closeRef = useRef(onClose);
	closeRef.current = onClose;
	useEffect(() => {
		if (!closing) return;
		const timer = setTimeout(() => closeRef.current(), EXIT_MS);
		return () => clearTimeout(timer);
	}, [closing]);

	const change = (next: CharacterLook) => {
		setPast((list) => [...list.slice(-49), look]);
		setLook(next);
	};

	const undo = () => {
		const previous = past.at(-1);
		if (!previous) return;
		setLook(previous);
		setPast(past.slice(0, -1));
	};

	const leave = () => {
		if (closing || status === "saving") return;
		if (sameLook(look, saved)) close();
		else setStatus("leaving");
	};

	const save = async () => {
		if (closing || status === "saving") return;
		if (sameLook(look, saved)) return close();
		setStatus("saving");
		try {
			const res = await api.put(`/users/${myId}/look`, { look }, { hideLoader: true } as any);
			// Con la sesión caducada la petición no falla, pero vuelve vacía
			if (!res.data?.look) throw new Error("Sin respuesta");

			useAuthStore.getState().setLook(res.data.look);
			announceAchievements(res.data.newAchievements);
			// Tu fila de la sala de espera, sin aguardar al aviso del servidor
			useRoomStore.setState(({ room }) => ({
				room: room && {
					...room,
					players: room.players?.map((p) => (String(p.id) === String(myId) ? { ...p, look: res.data.look } : p)),
				},
			}));
			close();
		} catch (err: any) {
			const data = err.response?.data;
			useToastStore
				.getState()
				.showToast(data?.error || data?.message || t("character:characterEditor.noSeHaPodidoGuardarTu"), "danger");
			setStatus("editing");
		}
	};

	// Escape: primero cierra la pregunta y, si no la hay, intenta salir
	const escapeRef = useRef(leave);
	escapeRef.current = () => (isAsking ? setStatus("editing") : leave());
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => e.key === "Escape" && escapeRef.current();
		window.addEventListener("keydown", handleKeyDown);
		const { overflow } = document.body.style;
		document.body.style.overflow = "hidden";
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			document.body.style.overflow = overflow;
		};
	}, []);

	const isPhotoTab = TABS[tab].rows[0].view === "photo";

	const goToTab = (index: number) => {
		const next = (index + TABS.length) % TABS.length;
		setTab(next);
		setAsked(null);
		tabRefs.current[next]?.focus();
		tabRefs.current[next]?.scrollIntoView({ block: "nearest", inline: "center" });
	};

	const handleTabKeys = (e: React.KeyboardEvent) => {
		const target = { ArrowRight: tab + 1, ArrowLeft: tab - 1, Home: 0, End: TABS.length - 1 }[e.key];
		if (target === undefined) return;
		e.preventDefault();
		goToTab(target);
	};

	return createPortal(
		<div className={`${styles.overlay} ${closing ? styles.closing : ""}`} data-archivo onMouseDown={(e) => e.target === e.currentTarget && leave()}>
			<div ref={boxRef} className={styles.box} role="dialog" aria-modal="true" aria-labelledby="editor-title" tabIndex={-1}>
				<header className={styles.top} inert={isAsking}>
					<button type="button" className={styles.back} onClick={leave}>
						<FaArrowLeft aria-hidden="true" />{" "}{t("character:characterEditor.volver")}</button>
					<h2 id="editor-title">{t("character:characterEditor.tuPersonaje")}</h2>
					<button
						type="button"
						className={styles.random}
						onClick={() => {
							change({ ...randomLook(undefined, unlocked ?? []), frame: look.frame, backdrop: look.backdrop });
							setRolls(rolls + 1);
						}}
					>
						<Dice rolls={rolls} />{" "}{t("character:characterEditor.alAzar")}</button>
				</header>

				<div className={`${styles.stage} ${isPhotoTab ? styles.wall : ""}`}>
					{isPhotoTab ? <Photo look={look} frame="full" className={styles.photo} /> : <Character look={look} view="full" className={styles.figure} />}
				</div>

				<div className={styles.panel} inert={isAsking}>
					<div className={styles.tabs} role="tablist" aria-label={t("character:characterEditor.partesDelPersonaje")} onKeyDown={handleTabKeys}>
						{TABS.map(({ name }, i) => (
							<button
								key={name}
								ref={(el) => {
									tabRefs.current[i] = el;
								}}
								type="button"
								role="tab"
								id={`editor-tab-${i}`}
								aria-selected={i === tab}
								aria-controls="editor-panel"
								tabIndex={i === tab ? 0 : -1}
								onClick={() => goToTab(i)}
							>
								{name}
							</button>
						))}
					</div>

					<div key={tab} id="editor-panel" className={styles.options} role="tabpanel" aria-labelledby={`editor-tab-${tab}`}>
						{TABS[tab].rows.map(({ piece, label, view }) => (
							<div key={piece} role="group" aria-label={label}>
								{!view && <p className={styles.label}>{label}</p>}
								<div className={view ? styles.grid : styles.colors}>
									{optionsOf(piece).map((value) => {
										const name = labelOf(piece, value, look.gender);
										const locked = isLocked(piece, value), level = levelOf(piece, value), coins = costsCoins(piece, value);
										const kind = coins ? styles.coins : level || lockOf(piece, value) ? `${styles.special} ${level ? styles.byLevel : ""} ${locked ? styles.locked : ""}` : "";
										const props = {
											type: "button" as const,
											"aria-pressed": look[piece] === value,
											onClick: () => {
												setAsked(locked ? { piece, value } : null);
												if (!locked && look[piece] !== value) change({ ...look, [piece]: value });
											},
										};
										return view ? (
											<button key={value} {...props} className={`${kind} ${piece === "frame" ? styles.framed : ""}`}>
												{view === "photo" ? <Photo look={{ ...look, [piece]: value }} frame={piece === "frame" ? "full" : "none"} /> : <Character look={preview(look, piece, value)} view={view} />}
												{locked && (
													<span className={styles.lock} aria-hidden="true">
														{coins ? <Coin /> : <FaLock />}
														{level}
													</span>
												)}
												{name}
												{locked && <span className="sr-only">{coins ? t("character:characterEditor.costaraMonedas") : level ? t("character:characterEditor.sinDesbloquearHastaNivel", { level }) : t("character:characterEditor.sinDesbloquear")}</span>}
											</button>
										) : (
											<button key={value} {...props} aria-label={name} title={name}>
												<span style={{ background: value }} />
											</button>
										);
									})}
								</div>
							</div>
						))}
					</div>

					<div role="status">
						{asked && (
							<p key={`${asked.piece}.${asked.value}`} className={styles.how}>
								{costsCoins(asked.piece, asked.value) ? <Coin /> : <FaLock aria-hidden="true" />}
								<span>
									<strong>{labelOf(asked.piece, asked.value, look.gender)}.</strong> {howToUnlock(asked.piece, asked.value, isGuest)}
								</span>
							</p>
						)}
					</div>

					<div className={styles.foot}>
						<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={undo} disabled={past.length === 0}>{t("character:characterEditor.deshacer")}</button>
						<button type="button" className={`ar-btn ${styles.save}`} onClick={save} aria-busy={status === "saving"}>
							{status === "saving" ? t("character:characterEditor.guardando") : t("character:characterEditor.guardar")}
						</button>
					</div>
				</div>

				{isAsking && (
					<LeaveQuestion
						boxRef={askRef}
						before={saved}
						after={look}
						onSave={save}
						onDiscard={close}
						onStay={() => setStatus("editing")}
					/>
				)}
			</div>
		</div>,
		document.body,
	);
}

function LeaveQuestion({
	boxRef,
	before,
	after,
	onSave,
	onDiscard,
	onStay,
}: {
	boxRef: React.RefObject<HTMLDivElement | null>;
	before: CharacterLook;
	after: CharacterLook;
	onSave: () => void;
	onDiscard: () => void;
	onStay: () => void;
}) {
	useDialogFocus(boxRef);

	return (
		<div className={styles.ask}>
			<div ref={boxRef} role="alertdialog" aria-modal="true" aria-labelledby="editor-ask" aria-describedby="editor-ask-text" tabIndex={-1}>
				<header>
					<h3 id="editor-ask">{t("character:characterEditor.guardarLosCambios")}</h3>
					<button type="button" className={styles.stay} onClick={onStay} aria-label={t("character:characterEditor.seguirEditando")} title={t("character:characterEditor.seguirEditando")}>
						<FaTimes aria-hidden="true" />
					</button>
				</header>
				<div className={styles.compare} aria-hidden="true">
					<figure>
						<Photo look={before} frame="full" />
						<figcaption>{t("character:characterEditor.antes")}</figcaption>
					</figure>
					<FaArrowLeft />
					<figure>
						<Photo look={after} frame="full" />
						<figcaption>{t("character:characterEditor.ahora")}</figcaption>
					</figure>
				</div>
				<p id="editor-ask-text">{t("character:characterEditor.siSalesSinGuardarTuPersonaje")}</p>
				<div className={styles.askActions}>
					<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={onDiscard}>{t("character:characterEditor.noGuardar")}</button>
					<button type="button" className="ar-btn ar-btn--sm" onClick={onSave}>{t("character:characterEditor.guardar")}</button>
				</div>
			</div>
		</div>
	);
}

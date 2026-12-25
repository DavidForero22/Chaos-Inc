// src/components/know-more/VersionTower.tsx
// Historial de versiones como edificio: cada versión es una planta, con la última arriba.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import { CHANGELOG_DATA } from "../../data/app/versions";
import styles from "./VersionTower.module.css";
import { t } from "../../i18n";
import { formatDate } from "../../i18n/format.ts";

/** Lo que dura la apertura en VersionTower.module.css, con algo de margen */
const OPENING_MS = 600;

const floorId = (version: string) => `v${version}`;

/** «22-12-2026» → fecha para máquinas y para personas */
function parseDate(date: string) {
	const iso = date.split("-").reverse().join("-");
	const text = formatDate(`${iso}T12:00:00`, {
		day: "numeric",
		month: "long",
		year: "numeric",
	});
	return { iso, text };
}

export default function VersionTower() {
	const [openId, setOpenId] = useState<number | null>(null);
	const [cabinTop, setCabinTop] = useState(0);
	const buttons = useRef(new Map<number, HTMLButtonElement>());
	const frame = useRef(0);

	// El ascensor para en la planta abierta. Por encima de ella todo está cerrado:
	// basta con sumar la altura de esas plantas, sin esperar a que acabe la animación.
	const stop = useRef(CHANGELOG_DATA[0].id);
	useLayoutEffect(() => {
		if (openId !== null) stop.current = openId;
		const place = () => {
			let top = 0;
			for (const { id } of CHANGELOG_DATA) {
				const height = buttons.current.get(id)?.offsetHeight ?? 0;
				if (id === stop.current) {
					setCabinTop(top + height / 2);
					return;
				}
				top += height;
			}
		};
		place();
		window.addEventListener("resize", place);
		return () => window.removeEventListener("resize", place);
	}, [openId]);

	// Un enlace como /know-more#v0.5.0 abre esa versión
	useEffect(() => {
		const linked = CHANGELOG_DATA.find(
			({ version }) => `#${floorId(version)}` === window.location.hash,
		);
		if (!linked) return;
		setOpenId(linked.id);
		const timer = setTimeout(
			() => buttons.current.get(linked.id)?.scrollIntoView({ block: "start" }),
			OPENING_MS,
		);
		return () => clearTimeout(timer);
	}, []);

	useEffect(() => () => cancelAnimationFrame(frame.current), []);

	const toggle = (id: number, version: string) => {
		const isClosing = openId === id;
		const button = buttons.current.get(id);
		const top = button?.getBoundingClientRect().top ?? 0;
		const until = performance.now() + OPENING_MS;

		setOpenId(isClosing ? null : id);
		history.replaceState(
			history.state,
			"",
			isClosing ? window.location.pathname : `#${floorId(version)}`,
		);

		// Al cerrarse una planta de más arriba, la que has pulsado no se te escapa de la vista
		cancelAnimationFrame(frame.current);
		const hold = () => {
			const moved = (button?.getBoundingClientRect().top ?? top) - top;
			if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
			if (performance.now() < until) frame.current = requestAnimationFrame(hold);
		};
		frame.current = requestAnimationFrame(hold);
	};

	/** Desde el final del texto: cierra la planta y te devuelve a ella */
	const collapse = (id: number) => {
		cancelAnimationFrame(frame.current);
		setOpenId(null);
		history.replaceState(history.state, "", window.location.pathname);

		const button = buttons.current.get(id);
		if (!button) return;
		button.focus({ preventScroll: true });
		const { top, bottom } = button.getBoundingClientRect();
		if (top >= 0 && bottom <= window.innerHeight) return;
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		button.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
	};

	return (
		<div className={styles.tower}>
			<div className={styles.sign} aria-hidden="true">{t("about:versionTower.chaosResources")}</div>
			<div className={styles.roof} aria-hidden="true" />

			<div className={styles.building}>
				<div className={styles.shaft} aria-hidden="true">
					<div
						className={`${styles.cabin} ${openId !== null ? styles.cabinOpen : ""}`}
						style={{ transform: `translateY(${cabinTop}px) translateY(-50%)` }}
					>
						<i />
						<i />
					</div>
				</div>

				<ol className={styles.floors}>
					{CHANGELOG_DATA.map((release) => {
						const isOpen = release.id === openId;
						const date = parseDate(release.date);
						return (
							<li key={release.id} className={isOpen ? styles.open : undefined}>
								<h3>
									<button
										type="button"
										id={floorId(release.version)}
										ref={(node) => {
											if (node) buttons.current.set(release.id, node);
											else buttons.current.delete(release.id);
										}}
										className={styles.floor}
										aria-expanded={isOpen}
										aria-controls={`floor-${release.id}`}
										onClick={() => toggle(release.id, release.version)}
									>
										<span className={styles.version}>{release.version}</span>
										<span className={styles.title}>
											{release.description.replace(/\.$/, "")}
										</span>
										<time className={styles.date} dateTime={date.iso}>
											{date.text}
										</time>
										<FaChevronDown className={styles.arrow} aria-hidden="true" />
									</button>
								</h3>

								<div id={`floor-${release.id}`} className={styles.reveal} inert={!isOpen}>
									<div className={styles.clip}>
										<div
											className={`${styles.content} ${release.notes.length ? "" : styles.single}`}
										>
											<section>
												<h4>{t("about:versionTower.queCambio")}</h4>
												<ul>
													{release.changes.map((change) => (
														<li key={change}>{change}</li>
													))}
												</ul>
											</section>
											{release.notes.length > 0 && (
												<section>
													<h4>{t("about:versionTower.notasDeDesarrollo")}</h4>
													{release.quote && (
														<blockquote className={styles.quote}>«{release.quote}»</blockquote>
													)}
													{release.notes.map((note) => (
														<p key={note}>{note}</p>
													))}
												</section>
											)}
											<button
												type="button"
												className={`ar-btn ar-btn--sm ar-btn--sec ${styles.collapse}`}
												aria-label={t("about:versionTower.contraerLaVersion", { version: release.version })}
												onClick={() => collapse(release.id)}
											>
												<FaChevronUp aria-hidden="true" />{" "}{t("about:versionTower.contraer")}</button>
										</div>
									</div>
								</div>
							</li>
						);
					})}
				</ol>
			</div>

			<div className={styles.ground} aria-hidden="true">
				<div className={styles.door} />
			</div>
		</div>
	);
}

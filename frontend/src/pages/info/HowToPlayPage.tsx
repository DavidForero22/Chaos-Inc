// src/pages/HowToPlayPage.tsx

import BoardLayout from "../../components/how-to-play/BoardGuide";
import CoreMechanics from "../../components/how-to-play/CoreMechanics";
import GameTheme from "../../components/how-to-play/GameTheme";
import RolesAndObjectives from "../../components/how-to-play/RolesAndObjectives";
import TurnFlow from "../../components/how-to-play/TurnFlow";
import { useEffect, useRef, useState } from "react";
import type React from "react";
import PageTitle from "../../components/ui/PageTitle";
import styles from "./HowToPlayPage.module.css";

// Índice del manual: pestañas adhesivas que llevan a cada capítulo
const CHAPTERS = [
	{ id: "theme-title", label: "Descripción", color: "#c9d6dc" },
	{ id: "roles-title", label: "Roles", color: "#fff35c" },
	{ id: "mechanics-title", label: "Mecánicas", color: "#f3b7a6" },
	{ id: "flow-title", label: "Turnos", color: "#bfe0c0" },
	{ id: "board-title", label: "El tablero", color: "#d6c8e6" },
];

// Las imágenes del manual se cargan al acercarse y empujan el contenido:
// se cargan antes de desplazarse para que el capítulo quede en su sitio.
async function goToChapter(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
	event.preventDefault();
	const target = document.getElementById(id);
	if (!target) return;

	const lazyImages = Array.from(
		document.querySelectorAll<HTMLImageElement>('main img[loading="lazy"]'),
	);
	lazyImages.forEach((img) => (img.loading = "eager"));

	// Esperar a las imágenes (como mucho 800 ms) y desplazarse con suavidad
	await Promise.race([
		Promise.allSettled(lazyImages.map((img) => img.decode())),
		new Promise((resolve) => setTimeout(resolve, 800)),
	]);
	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;
	target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });

	history.replaceState(null, "", `#${id}`);
	target.setAttribute("tabindex", "-1");
	target.focus({ preventScroll: true });
}

/** Capítulo que se está leyendo: el último cuyo título ha llegado arriba de la pantalla */
function useCurrentChapter() {
	const [current, setCurrent] = useState(CHAPTERS[0].id);

	useEffect(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			// Un poco por debajo de donde queda el título al saltar a él desde el índice
			const line = 160;
			const reached = CHAPTERS.filter(({ id }) => {
				const title = document.getElementById(id);
				return title && title.getBoundingClientRect().top <= line;
			});
			setCurrent((reached.at(-1) ?? CHAPTERS[0]).id);
		};
		const schedule = () => {
			frame ||= requestAnimationFrame(update);
		};

		update();
		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", schedule);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", schedule);
		};
	}, []);

	return current;
}

export default function HowToPlayPage() {
	const current = useCurrentChapter();
	const listRef = useRef<HTMLUListElement>(null);

	// En el móvil el índice es una tira que se desliza: la pestaña actual siempre queda a la vista
	useEffect(() => {
		const list = listRef.current;
		const tab = list?.querySelector<HTMLElement>("[aria-current]");
		if (!list || !tab) return;
		list.scrollTo({
			left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
			behavior: "smooth",
		});
	}, [current]);

	return (
		<main className={styles.manual}>
			<PageTitle
				title="Cómo jugar"
				kicker="Manual del empleado · Prohibido leerlo en horario laboral"
			/>

			<nav className={styles.flags} aria-label="Capítulos del manual">
				<ul ref={listRef}>
					{CHAPTERS.map((chapter) => (
						<li key={chapter.id}>
							<a
								href={`#${chapter.id}`}
								onClick={(event) => goToChapter(event, chapter.id)}
								aria-current={chapter.id === current ? "location" : undefined}
								style={{ backgroundColor: chapter.color }}
							>
								{chapter.label}
							</a>
						</li>
					))}
				</ul>
			</nav>

			<div className={styles.body}>
				<GameTheme />
				<hr />
				<RolesAndObjectives />
				<hr />
				<CoreMechanics />
				<hr />
				<TurnFlow />
				<hr />
				<BoardLayout />
			</div>
		</main>
	);
}

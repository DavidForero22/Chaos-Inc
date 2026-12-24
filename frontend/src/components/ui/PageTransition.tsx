// src/components/ui/PageTransition.tsx
// Cambio de página «por piezas»: lo anterior se apaga y lo nuevo se coloca en orden de lectura
// (título, texto, tarjetas). La carpeta y las pestañas no se mueven.
// Es una clase porque solo getSnapshotBeforeUpdate deja copiar la página anterior antes de que React la quite.

import { Component, createRef } from "react";
import type { ReactNode } from "react";
import { trackPageEntrance } from "../../utils/pageEntrance";
import styles from "./PageTransition.module.css";

const LEAVE_MS = 80;
const ENTER_MS = 220;
const ENTER_DELAY = 60;
/** Lo que tarda cada pieza respecto a la anterior; de la quinta en adelante entran juntas */
const STEP_MS = 35;
const MAX_STEP = 4;
const EASE_OUT = "cubic-bezier(.2, .7, .3, 1)";

/** Un bloque más bajo que esto entra entero */
const MIN_SPLIT_HEIGHT = 160;
const MAX_DEPTH = 5;
const GROUPS = new Set(["MAIN", "SECTION", "DIV", "UL", "OL"]);

/** ¿Se ve la caja en sí (fondo, borde o sombra)? Entonces no se separa de su contenido */
function isPainted(el: Element) {
	const css = getComputedStyle(el);
	return (
		css.backgroundColor !== "rgba(0, 0, 0, 0)" ||
		css.backgroundImage !== "none" ||
		css.boxShadow !== "none" ||
		[css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth].some((w) => parseFloat(w) > 0)
	);
}

/** Bloques visibles en pantalla, en orden de lectura */
function findPieces(parent: Element, depth = 0): Element[] {
	return [...parent.children].flatMap((el) => {
		const { top, bottom, height } = el.getBoundingClientRect();
		if (!height || bottom < 0 || top > window.innerHeight) return [];
		const splits =
			depth < MAX_DEPTH && GROUPS.has(el.tagName) && height > MIN_SPLIT_HEIGHT && el.children.length > 0 && !isPainted(el);
		return splits ? findPieces(el, depth + 1) : [el];
	});
}

interface Props {
	/** Ruta actual: al cambiar, se anima */
	path: string;
	children: ReactNode;
}

interface Snapshot {
	/** Copia de la página anterior, o null si aún estaba entrando */
	copy: Node | null;
	top: number;
}

export default class PageTransition extends Component<Props> {
	private page = createRef<HTMLDivElement>();
	private previous = createRef<HTMLDivElement>();
	private running: Animation[] = [];

	getSnapshotBeforeUpdate(prev: Props): Snapshot | null {
		const page = this.page.current;
		if (prev.path === this.props.path || !page) return null;
		const entering = this.running.some((a) => a.playState === "running");
		return { copy: entering ? null : page.cloneNode(true), top: page.getBoundingClientRect().top };
	}

	componentDidUpdate(_props: Props, _state: unknown, snapshot: Snapshot | null) {
		const page = this.page.current;
		const previous = this.previous.current;
		if (!snapshot || !page || !previous) return;

		this.stop();
		// Antes de pintar, para que la página anterior no dé un salto al volver arriba
		window.scrollTo({ top: 0, behavior: "instant" });
		const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		if (snapshot.copy) {
			previous.replaceChildren(snapshot.copy);
			(snapshot.copy as HTMLElement).style.marginTop = `${snapshot.top - page.getBoundingClientRect().top}px`;
			// Pieza a pieza y no el conjunto: con opacidad, el conjunto sería una capa aparte y lo que
			// asoma por detrás de la hoja (el índice de «Cómo jugar») saltaría por encima
			const leaving = findPieces(previous).map((el) =>
				el.animate({ opacity: 0 }, { duration: LEAVE_MS, fill: "forwards" }),
			);
			this.running.push(...leaving);
			Promise.all(leaving.map((a) => a.finished)).then(
				() => previous.replaceChildren(),
				() => {}, // Cancelada por otro cambio de página, que ya la ha quitado
			);
		}

		findPieces(page).forEach((el, i) => {
			this.running.push(
				// Solo el inicio (offset 0): el final es el estilo propio de cada pieza
				el.animate([{ offset: 0, opacity: 0, ...(!calm && { translate: "0 10px" }) }], {
					duration: calm ? LEAVE_MS : ENTER_MS,
					delay: ENTER_DELAY + (calm ? 0 : Math.min(i, MAX_STEP) * STEP_MS),
					easing: EASE_OUT,
					fill: "backwards",
				}),
			);
		});
		trackPageEntrance(this.running);
	}

	componentWillUnmount() {
		this.stop();
	}

	private stop() {
		this.running.forEach((a) => a.cancel());
		this.running = [];
		this.previous.current?.replaceChildren();
	}

	render() {
		return (
			<div className={styles.wrapper}>
				<div ref={this.page}>{this.props.children}</div>
				<div ref={this.previous} className={styles.previous} aria-hidden="true" inert />
			</div>
		);
	}
}

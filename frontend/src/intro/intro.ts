// src/intro/intro.ts
// Controla la animación de inicio. index.html decide si toca verla y pone data-intro en <html>;
// aquí se reproduce, se espera a que la página esté lista y se retira.

import "./intro.css";
import { findLanding } from "./logo";
import type { Landing } from "./logo";
import { BOOM, COVERED, createFight, EXIT, LANDED, LOOP, TITLE_END, TITLE_STILL } from "./scene";
import { inEnglish, TITLE_FONT } from "./stage";

/** Lo lanza la maqueta cuando la primera página ya está pintada */
export const PAGE_READY = "pagina-lista";
/** Pase lo que pase, a los nueve segundos se entra en la web */
const MAX_WAIT = 9000;
/** Lo que se ve el título quieto con «reducir movimiento» */
const STILL = 1200;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** La página está pintada y las imágenes que se ven, descargadas */
async function pageReady() {
	if (!document.documentElement.dataset.pagina)
		await new Promise<void>((done) => window.addEventListener(PAGE_READY, () => done(), { once: true }));
	const images = [...document.querySelectorAll<HTMLImageElement>("#root img")].filter((img) => img.getBoundingClientRect().top < innerHeight);
	await Promise.all(images.map((img) => img.decode().catch(() => {})));
}

export async function playIntro() {
	const root = document.documentElement;
	const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
	let ready = false;
	void Promise.race([pageReady(), wait(MAX_WAIT)]).then(() => (ready = true));

	const overlay = document.createElement("div");
	overlay.className = "intro";
	overlay.innerHTML = '<div class="intro-mundo" aria-hidden="true"></div><button type="button" class="intro-saltar"></button>';
	overlay.lastElementChild!.textContent = inEnglish() ? "Skip" : "Saltar";
	const world = overlay.firstElementChild as HTMLElement;

	// Medidas de la escena: como mínimo las del diseño, y el resto de la pantalla se llena con más pared
	const wide = innerWidth > innerHeight;
	const scale = Math.min(innerWidth / (wide ? 1180 : 760), innerHeight / (wide ? 680 : 1300));
	const W = Math.round(innerWidth / scale), H = Math.round(innerHeight / scale);
	const view = () => {
		const k = Math.max(innerWidth / W, innerHeight / H);
		return { k, x: (innerWidth - W * k) / 2, y: (innerHeight - H * k) / 2 };
	};
	const fit = () => {
		const { k, x, y } = view();
		world.style.cssText = `width:${W}px;height:${H}px;transform:translate(${x}px,${y}px) scale(${k})`;
	};
	/** El sitio de la C en el menú, pasado a medidas de la escena */
	const landing = (): Landing | null => {
		const to = findLanding(), { k, x, y } = view();
		return to && { ...to, x: (to.x - x) / k, y: (to.y - y) / k, box: to.box / k };
	};
	fit();

	const font = document.fonts.load(TITLE_FONT, "CHAOS").catch(() => []);
	if (calm) await Promise.race([font, wait(800)]);
	const render = createFight(world, W, H, Math.min(1.6, scale * Math.min(devicePixelRatio, 1.5)));
	let t = calm ? TITLE_STILL : 0, extra = 0, out = -1, skipped = false, flies = true;
	render(t, extra, out, flies, null);
	document.body.append(overlay);
	delete root.dataset.intro;
	root.classList.add("con-intro");
	// El icono del menú no se ve hasta que llega la C
	if (!calm) root.classList.add("logo-en-vuelo");

	const skip = () => (skipped = true);
	overlay.addEventListener("click", skip);
	window.addEventListener("keydown", skip);
	window.addEventListener("resize", fit);

	if (calm) {
		const start = performance.now();
		while (!skipped && (!ready || performance.now() - start < STILL)) await wait(60);
	} else {
		await new Promise<void>((done, fail) => {
			let last = performance.now();
			const frame = (now: number) => {
				const dt = Math.min(0.1, (now - last) / 1000);
				last = now;
				t += dt;
				if (t >= LOOP[1] && t - dt < LOOP[1] && !ready && !skipped) {
					t -= LOOP[1] - LOOP[0];
					extra += LOOP[1] - LOOP[0];
				}
				if (out >= 0) {
					// Con la pantalla tapada de humo se espera, si hace falta, a que haya algo que enseñar
					const next = out + dt;
					out = !ready && next > COVERED ? COVERED : next;
				} else if (skipped || t >= TITLE_END) {
					out = 0;
					// Si se salta antes de la explosión no hay vuelo: el icono ya está en su sitio
					flies = t >= BOOM;
					if (!flies) root.classList.remove("logo-en-vuelo");
				}
				if (out >= COVERED) root.classList.remove("con-intro");
				try {
					const to = flies && out > COVERED ? landing() : null;
					// En ordenador el icono releva a la C al terminar; en móvil las rayas salen cuando se encoge
					if (out >= (to?.menu ? LANDED + 0.15 : EXIT)) root.classList.remove("logo-en-vuelo");
					render(t, extra, out, flies, to);
				} catch (error) {
					// Si algo falla, main.tsx retira la animación y deja la web a la vista
					return fail(error);
				}
				if (out >= EXIT) done();
				else requestAnimationFrame(frame);
			};
			requestAnimationFrame(frame);
		});
	}

	root.classList.remove("con-intro", "logo-en-vuelo");
	overlay.removeEventListener("click", skip);
	window.removeEventListener("keydown", skip);
	window.removeEventListener("resize", fit);
	overlay.remove();
}

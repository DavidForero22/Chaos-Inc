// src/intro/afterIntro.ts

/** Espera a que la animación de inicio deje ver la página; si no hay animación, sigue al momento */
export async function afterIntro() {
	const root = document.documentElement;
	while (root.dataset.intro || root.classList.contains("con-intro")) await new Promise((done) => setTimeout(done, 200));
}

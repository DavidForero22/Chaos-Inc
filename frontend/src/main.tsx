import "./index.css";

// La animación de inicio va en su propio archivo, pequeño, para que empiece mientras se descarga la web
if (document.documentElement.dataset.intro) {
	import("./intro/intro.ts")
		.then(({ playIntro }) => playIntro())
		.catch(() => {
			delete document.documentElement.dataset.intro;
			document.documentElement.classList.remove("con-intro", "logo-en-vuelo");
			document.querySelector(".intro")?.remove();
		});
}

import("./boot.tsx");

import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { loadTexts, startLanguage } from "./i18n/index.ts";
import { useSettingsStore } from "./store/ui/useSettingsStore.ts";
import { TEXT_PAGES } from "./pages/textPages.ts";

const root = document.getElementById("root")!;

// Los textos de la web, en el idioma elegido en este navegador
const texts = startLanguage(useSettingsStore.getState().language);

const start = () => {
	createRoot(root).render(<App />);
	// Los de la partida y el perfil se adelantan, ya con la web a la vista
	void loadTexts("play");
};

// Si el HTML ya trae el texto de la página, se deja a la vista hasta tener el código que lo sustituye
const page = root.hasChildNodes() ? TEXT_PAGES[window.location.pathname] : undefined;
if (page) texts.then(page.preload).then(start, start);
else texts.then(start);

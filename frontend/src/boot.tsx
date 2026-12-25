import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { TEXT_PAGES } from "./pages/textPages.ts";

const root = document.getElementById("root")!;
const start = () => createRoot(root).render(<App />);

// Si el HTML ya trae el texto de la página, se deja a la vista hasta tener el código que lo sustituye
const page = root.hasChildNodes() ? TEXT_PAGES[window.location.pathname] : undefined;
if (page) page.preload().then(start, start);
else start();

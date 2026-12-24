import { defineConfig, type HtmlTagDescriptor, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * main.tsx pide la web (boot.tsx) con import() para que la animación de inicio no la espere.
 * Esto la anuncia ya en el HTML: sin ello, cada carga tardaría un viaje de red más.
 */
const preloadBoot = (): Plugin => ({
	name: "preload-boot",
	transformIndexHtml: {
		order: "post",
		handler(html, { bundle }) {
			const boot = Object.values(bundle ?? {}).find((file) => file.type === "chunk" && file.name === "boot");
			if (boot?.type !== "chunk") return;
			const tag = (attrs: HtmlTagDescriptor["attrs"]): HtmlTagDescriptor => ({ tag: "link", attrs: { ...attrs, crossorigin: true }, injectTo: "head" });
			return [
				...[boot.fileName, ...boot.imports].filter((file) => !html.includes(file)).map((file) => tag({ rel: "modulepreload", href: `/${file}` })),
				...[...(boot.viteMetadata?.importedCss ?? [])].map((file) => tag({ rel: "preload", as: "style", href: `/${file}` })),
			];
		},
	},
});

/** Páginas a las que se suele llegar desde fuera */
const ENTRY_PAGES: Record<string, string> = {
	"/": "MainMenuPage",
	"/rooms": "RoomsPage",
	"/leaderboard": "LeaderboardPage",
	"/how-to-play": "HowToPlayPage",
	"/know-more": "KnowMorePage",
};

/**
 * Pide el código de la página de entrada a la vez que el de la web, sin ejecutarlo.
 * Sin esto no se pide hasta que App.tsx arranca: otro viaje de red.
 */
const preloadPage = (): Plugin => ({
	name: "preload-page",
	transformIndexHtml: {
		order: "post",
		handler(html, { bundle }) {
			if (!bundle) return;
			const filesOf = (page: string) => {
				const files = new Set<string>();
				const visit = (fileName: string) => {
					const chunk = bundle[fileName];
					if (chunk?.type !== "chunk" || files.has(fileName)) return;
					files.add(fileName);
					chunk.viteMetadata?.importedCss.forEach((css) => files.add(css));
					chunk.imports.forEach(visit);
				};
				const entry = Object.values(bundle).find((file) => file.type === "chunk" && file.name === page);
				if (entry) visit(entry.fileName);
				return [...files].filter((file) => !html.includes(file));
			};
			const pages = Object.fromEntries(Object.entries(ENTRY_PAGES).map(([path, page]) => [path, filesOf(page)]));
			return [{
				tag: "script",
				children: `for (const f of (${JSON.stringify(pages)})[location.pathname] || []) { const l = document.createElement("link"); l.crossOrigin = ""; if (f.endsWith(".css")) { l.rel = "preload"; l.as = "style"; } else l.rel = "modulepreload"; l.href = "/" + f; document.head.append(l); }`,
				injectTo: "head",
			}];
		},
	},
});

export default defineConfig({
	plugins: [react(), tailwindcss(), preloadBoot(), preloadPage()],
	server: {
		watch: {
			usePolling: true,
		},
		host: true,
		strictPort: true,
	},
	build: {
		rollupOptions: {
			output: {
				// Dividir el código en archivos separados
				manualChunks: (id) => {
					if (id.includes("node_modules")) {
						// Lo que usan las gráficas (zrender es su motor de dibujo): solo hace falta con ellas
						if (/echarts|zrender|tslib|size-sensor|fast-deep-equal/.test(id)) {
							return "vendor-echarts"; 
						}
						if (id.includes("react-icons")) {
							return; // cada página se lleva solo sus iconos
						}
						// La conexión en directo: solo en salas y partidas
						if (id.includes("pusher-js") || id.includes("laravel-echo")) {
							return "vendor-echo";
						}
						if (
							id.includes("react") ||
							id.includes("react-dom") ||
							id.includes("react-router")
						) {
							return "vendor-react"; 
						}
						return "vendor"; 
					}
				},
			},
		},
	},
});

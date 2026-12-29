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

/**
 * En desarrollo, 127.0.0.1 lleva a localhost. El servidor responde en localhost, y desde la otra dirección
 * el navegador no comparte sus cookies: iniciar sesión daría «CSRF token mismatch».
 */
const redirectToLocalhost = (): Plugin => ({
	name: "redirect-to-localhost",
	configureServer(server) {
		server.middlewares.use((req, res, next) => {
			const { host, accept } = req.headers;
			if (!host?.startsWith("127.0.0.1") || !accept?.includes("text/html")) return next();
			res.writeHead(302, { Location: `http://${host.replace("127.0.0.1", "localhost")}${req.url}` }).end();
		});
	},
});

export default defineConfig({
	plugins: [react(), tailwindcss(), preloadBoot(), redirectToLocalhost()],
	server: {
		watch: {
			usePolling: true,
		},
		host: true,
		strictPort: true,
	},
	build: {
		// Lo lee scripts/prerender.ts
		manifest: true,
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

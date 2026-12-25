// scripts/prerender.ts
// Último paso de «bun run build». A partir de src/data/app/pages.ts escribe:
//   dist/_html/*.html   el HTML de cada página, con su título, su descripción y (en las de texto) su contenido
//   dist/sitemap.xml y dist/robots.txt
//   nginx-pages.conf    qué HTML corresponde a cada ruta; las demás responden 404
// VITE_SITE_URL es la dirección pública (https://dominio). Sin ella no hay sitemap ni direcciones absolutas.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { NOT_FOUND, PAGES, SITE_NAME, descriptionOf, pathPattern, titleOf, type PageInfo } from "../src/data/app/pages.ts";
import { DEFAULT_LANGUAGE, startLanguage } from "../src/i18n/index.ts";

// Lo único del navegador que se consulta al cargar los módulos de la web
const storage = { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
Object.assign(globalThis, { localStorage: storage, sessionStorage: storage });

await startLanguage(DEFAULT_LANGUAGE);

const compiled = "../dist-ssr/prerender.js"; // No existe hasta compilar: así TypeScript no lo busca
const { renderPage } = (await import(compiled)) as { renderPage: (path: string) => Promise<string> };

const site = process.env.VITE_SITE_URL?.trim() ? new URL(process.env.VITE_SITE_URL.trim()).origin : "";
if (!site) console.warn("Falta VITE_SITE_URL: sin sitemap ni direcciones absolutas para buscadores.");

// ── Que no falte ninguna ruta ──
const known = new Set(PAGES.map((page) => page.path));
const app = readFileSync("src/App.tsx", "utf8");
const missing = [...app.matchAll(/path="([^"]+)"/g)].map(([, path]) => path!).filter((path) => !path.includes("*") && !known.has(path));
if (missing.length) throw new Error(`Rutas de App.tsx que faltan en src/data/app/pages.ts: ${missing.join(", ")}`);

// ── Archivos de cada página ──
type Entry = { file: string; name?: string; css?: string[]; imports?: string[] };
const manifest: Record<string, Entry> = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));

function filesOf(key: string, js = new Set<string>(), css = new Set<string>(), seen = new Set<string>()) {
	// Un archivo que comparten varias páginas no figura por su ruta, solo por su nombre
	const name = key.split("/").pop()!.replace(/\.\w+$/, "");
	const entry = manifest[key] ?? Object.values(manifest).find((other) => other.name === name);
	if (!entry) throw new Error(`«${key}» no está en la web compilada`);
	if (seen.has(key)) return { js, css };
	seen.add(key);
	entry.imports?.forEach((dep) => filesOf(dep, js, css, seen));
	js.add(entry.file);
	entry.css?.forEach((file) => css.add(file));
	return { js, css };
}

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const template = readFileSync("dist/index.html", "utf8");

/** Cambia un trozo de index.html y avisa si ya no está */
function swap(html: string, pattern: RegExp, value: string) {
	if (!pattern.test(html)) throw new Error(`index.html ya no contiene ${pattern}`);
	return html.replace(pattern, () => value);
}

const GAME_DATA = {
	"@context": "https://schema.org",
	"@type": "VideoGame",
	name: SITE_NAME,
	description: PAGES[0]!.description,
	url: `${site}/`,
	image: `${site}/og-preview.jpg`,
	inLanguage: "es",
	genre: ["Juego de cartas", "Roles ocultos"],
	gamePlatform: "Navegador web",
	applicationCategory: "Game",
	operatingSystem: "Any",
	playMode: "MultiPlayer",
	numberOfPlayers: { "@type": "QuantitativeValue", minValue: 3, maxValue: 6 },
	author: { "@type": "Person", name: "David Forero" },
	offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
};

async function htmlOf(page: PageInfo) {
	const title = escape(titleOf(page));
	const description = escape(descriptionOf(page));
	const head: string[] = [];

	let html = swap(template, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
	for (const name of ['name="description"', 'property="og:description"', 'name="twitter:description"']) {
		html = swap(html, new RegExp(`<meta ${name}\\s+content="[^"]*" />`), `<meta ${name} content="${description}" />`);
	}
	for (const name of ['property="og:title"', 'name="twitter:title"']) {
		html = swap(html, new RegExp(`<meta ${name}\\s+content="[^"]*" />`), `<meta ${name} content="${title}" />`);
	}
	html = html.replaceAll('content="/og-preview.jpg"', `content="${site}/og-preview.jpg"`);

	if (!page.index) head.push('<meta name="robots" content="noindex" />');
	else if (site) {
		head.push(`<link rel="canonical" href="${site}${page.path}" />`, `<meta property="og:url" content="${site}${page.path}" />`);
	}
	if (page.path === "/" && site) {
		head.push(`<script type="application/ld+json">${JSON.stringify(GAME_DATA).replace(/</g, "\\u003c")}</script>`);
	}

	if (page.file) {
		const own = filesOf(`src/pages/${page.file}`);
		if (page.prerender) {
			const content = await renderPage(page.path);
			html = swap(html, /<div id="root"><\/div>/, `<div id="root">${content}</div>`);
			// Con el texto ya puesto, los estilos tienen que estar antes de pintar. En el orden en que los carga la web
			for (const file of new Set([...filesOf("src/boot.tsx").css, ...own.css])) {
				if (!html.includes(`rel="stylesheet" crossorigin href="/${file}"`)) head.push(`<link rel="stylesheet" crossorigin href="/${file}">`);
			}
			// La foto grande, la primera
			const photo = content.match(/<img[^>]*fetchPriority="high"[^>]*>/i)?.[0];
			const srcset = photo?.match(/srcSet="([^"]+)"/i)?.[1];
			const sizes = photo?.match(/sizes="([^"]+)"/i)?.[1];
			if (srcset && sizes) head.unshift(`<link rel="preload" as="image" fetchpriority="high" imagesrcset="${srcset}" imagesizes="${sizes}">`);
		} else {
			for (const file of own.css) if (!html.includes(file)) head.push(`<link rel="preload" as="style" crossorigin href="/${file}">`);
		}
		for (const file of own.js) if (!html.includes(file)) head.push(`<link rel="modulepreload" crossorigin href="/${file}">`);
	}

	// Los textos del idioma por defecto, sin esperar a que el código los pida
	for (const group of page.file && /^(info|legal)\//.test(page.file) ? ["base", "pages"] : ["base"]) {
		for (const file of filesOf(`src/locales/${DEFAULT_LANGUAGE}/${group}.ts`).js) if (!html.includes(file)) head.push(`<link rel="modulepreload" crossorigin href="/${file}">`);
	}

	html = html.replace("</head>", () => `  ${head.join("\n  ")}\n</head>`);
	// El texto ya se lee sin el código: que no le quite la conexión a los estilos y las imágenes
	return page.prerender ? html.replaceAll('<link rel="modulepreload"', '<link rel="modulepreload" fetchpriority="low"') : html;
}

const fileName = (path: string) => `${path.slice(1).replace(/\/:\w+/g, "-id").replaceAll("/", "-") || "index"}.html`;

rmSync("dist/_html", { recursive: true, force: true });
mkdirSync("dist/_html");
for (const page of PAGES) writeFileSync(`dist/_html/${fileName(page.path)}`, await htmlOf(page));
writeFileSync("dist/_html/404.html", await htmlOf(NOT_FOUND));

writeFileSync(
	"nginx-pages.conf",
	`# Generado al compilar la web: el HTML de cada ruta\nmap $uri $page {\n\tdefault "";\n${PAGES.map((page) => {
		const key = page.path.includes(":") ? `"~${pathPattern(page.path)}"` : page.path;
		return `\t${key} ${fileName(page.path)};`;
	}).join("\n")}\n}\n`,
);

if (site) {
	const urls = PAGES.filter((page) => page.index).map((page) => `  <url><loc>${site}${page.path}</loc></url>`);
	writeFileSync(
		"dist/sitemap.xml",
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
	);
}
// Lo privado no se bloquea aquí: un buscador que no puede entrar tampoco ve el «noindex»
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ""}`);

rmSync("dist/.vite", { recursive: true, force: true });
rmSync("dist-ssr", { recursive: true, force: true });
console.log(`${PAGES.length + 1} páginas, ${PAGES.filter((page) => page.prerender).length} con su texto en el HTML.`);

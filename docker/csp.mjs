// docker/csp.mjs
// Escribe las cabeceras de seguridad de Nginx al construir la web, porque la CSP depende
// de los dominios de la API y del WebSocket, y de los scripts incrustados en index.html.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [, , htmlPath, outPath] = process.argv;
const { VITE_API_URL, VITE_REVERB_HOST, VITE_REVERB_PORT, VITE_REVERB_SCHEME } = process.env;

const api = VITE_API_URL ? new URL(VITE_API_URL.trim()).origin : "";
const secure = VITE_REVERB_SCHEME?.trim() !== "http";
const port = VITE_REVERB_PORT?.trim();
const ws = VITE_REVERB_HOST
	? `${secure ? "wss" : "ws"}://${VITE_REVERB_HOST.trim()}${port && port !== (secure ? "443" : "80") ? `:${port}` : ""}`
	: "";

// El navegador calcula el hash con saltos de línea de Unix, aunque el archivo venga de Windows
const html = readFileSync(htmlPath, "utf8").replace(/\r\n?/g, "\n");
const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
	([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
);

const csp = [
	"default-src 'self'",
	`script-src 'self' ${inlineScripts.join(" ")}`,
	"style-src 'self' 'unsafe-inline'",
	`img-src 'self' data: blob: ${api}`,
	"font-src 'self' data:",
	"media-src 'self' data: blob:",
	`connect-src 'self' ${api} ${ws}`,
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].map((rule) => rule.replace(/\s+/g, " ").trim()).join("; ");

// En pruebas: el navegador avisa en la consola, pero no bloquea nada. Cuando lleve un tiempo
// sin avisos, cambiar el nombre por Content-Security-Policy
const headers = {
	"Content-Security-Policy-Report-Only": csp,
	"Strict-Transport-Security": "max-age=31536000",
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
	"Referrer-Policy": "strict-origin-when-cross-origin",
	"Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

writeFileSync(outPath, Object.entries(headers).map(([name, value]) => `add_header ${name} "${value}" always;`).join("\n") + "\n");

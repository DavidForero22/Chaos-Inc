// scripts/check-texts.ts
// Comprueba los textos de la web (bun run check:texts; también al compilar):
//   · cada idioma tiene las mismas claves que el español, sin faltar ni sobrar, y con las mismas variables
//   · la web no pide claves que no existen ni guarda textos que nadie usa
// Los del servidor, y que las cartas se llamen igual en los dos sitios, en backend/tests/Feature/TextsTest.php

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const REFERENCE = "es";
const LOCALES = "src/locales";

type Texts = Map<string, string>;
const problems: string[] = [];

function flatten(value: unknown, path: string, into: Texts) {
	if (typeof value === "string") into.set(path, value);
	else for (const [key, child] of Object.entries(value as object)) flatten(child, path ? `${path}.${key}` : key, into);
	return into;
}

/** Los plurales cambian de un idioma a otro: «x_one» y «x_other» cuentan como una sola clave */
const PLURAL = /_(zero|one|two|few|many|other)$/;
const variables = (text: string, pattern: RegExp) => [...new Set(text.match(pattern) ?? [])].sort().join(" ");

function compare(name: string, reference: Texts, other: Texts, pattern: RegExp) {
	const base = (key: string) => (reference.has(`${key.replace(PLURAL, "")}_other`) ? key.replace(PLURAL, "") : key);
	const wanted = new Set([...reference.keys()].map(base));
	const found = new Set([...other.keys()].map(base));
	for (const key of wanted) if (!found.has(key)) problems.push(`${name}: falta «${key}»`);
	for (const key of found) if (!wanted.has(key)) problems.push(`${name}: sobra «${key}»`);
	for (const [key, text] of other) {
		if (!text.trim()) problems.push(`${name}: «${key}» está vacío`);
		const original = reference.get(key) ?? reference.get(`${base(key)}_other`);
		if (original === undefined) continue;
		// En singular puede sobrar el número: «una carta»
		const clean = (list: string) => (PLURAL.test(key) ? list.replace(/\{\{count\}\} ?/, "").trim() : list);
		const [a, b] = [clean(variables(original, pattern)), clean(variables(text, pattern))];
		if (a !== b) problems.push(`${name}: «${key}» lleva [${b}] y en español [${a}]`);
	}
}

// ── Web ──
const webTexts = (language: string) => {
	const texts: Texts = new Map();
	for (const file of readdirSync(join(LOCALES, language)).filter((f) => f.endsWith(".json"))) {
		const content = JSON.parse(readFileSync(join(LOCALES, language, file), "utf8"));
		for (const [key, text] of flatten(content, "", new Map())) texts.set(`${file.replace(".json", "")}:${key}`, text);
	}
	return texts;
};
const web = webTexts(REFERENCE);
for (const language of readdirSync(LOCALES)) {
	if (language !== REFERENCE) compare(`web/${language}`, web, webTexts(language), /\{\{\w+\}\}|<\/?\d+>/g);
}

// ── Claves que pide el código ──
const used = new Set<string>();
const prefixes: string[] = [];
(function read(folder: string) {
	for (const name of readdirSync(folder)) {
		const path = join(folder, name);
		if (statSync(path).isDirectory()) {
			if (path !== join("src", "locales")) read(path);
		} else if (/\.tsx?$/.test(name)) {
			const code = readFileSync(path, "utf8");
			for (const [, key] of code.matchAll(/["'`]([a-z]+:\w+\.[^"'`$\s]+)["'`]/g)) used.add(key!);
			for (const [, key] of code.matchAll(/`([a-z]+:\w+\.[^`$]*)\$\{/g)) prefixes.push(key!);
		}
	}
})("src");
const exists = (key: string) => web.has(key) || web.has(`${key}_other`);
const files = new Set([...web.keys()].map((key) => key.split(":")[0]));
for (const key of used) if (files.has(key.split(":")[0]!) && !exists(key)) problems.push(`web: el código pide «${key}», que no existe`);
for (const key of web.keys()) {
	if (!used.has(key) && !used.has(key.replace(PLURAL, "")) && !prefixes.some((prefix) => key.startsWith(prefix))) {
		problems.push(`web: nadie usa «${key}»`);
	}
}

if (problems.length) {
	console.error(`Textos con problemas (${problems.length}):\n${problems.map((problem) => `  · ${problem}`).join("\n")}`);
	process.exit(1);
}
console.log(`Textos correctos: ${web.size} en español.`);

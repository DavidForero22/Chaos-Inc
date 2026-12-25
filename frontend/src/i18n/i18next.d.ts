import "i18next";
import type base from "../locales/es/base.ts";
import type pages from "../locales/es/pages.ts";
import type play from "../locales/es/play.ts";

// Una clave que no existe en español es un error de TypeScript
declare module "i18next" {
	interface CustomTypeOptions {
		defaultNS: "common";
		resources: typeof base & typeof play & typeof pages;
	}
}

// src/i18n/useLanguage.ts
import { useTranslation } from "react-i18next";
import type { Language } from "./index.ts";

/** Idioma actual, para lo que guarda textos ya escritos: ponlo en las dependencias de useMemo o useEffect */
export const useLanguage = () => useTranslation().i18n.language as Language;

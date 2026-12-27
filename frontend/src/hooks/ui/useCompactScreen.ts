// src/hooks/ui/useCompactScreen.ts
// Pantalla en la que la mesa usa el diseño de móvil: estrecha o muy baja.

import { useMediaQuery } from "./useMediaQuery.ts";

export const useCompactScreen = () => useMediaQuery("(max-width: 1023px), (max-height: 700px)");

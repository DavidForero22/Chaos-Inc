// src/hooks/admin/useAdminResource.ts
// Carga un recurso de la administración, con recarga manual y sondeo opcional.

import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../api/axios";

interface Options {
	/** Recargar cada N milisegundos mientras el componente esté montado */
	pollMs?: number;
}

export function useAdminResource<T>(url: string | null, options: Options = {}) {
	const [data, setData] = useState<T | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const urlRef = useRef(url);
	urlRef.current = url;

	const load = useCallback(async (silent = false) => {
		const current = urlRef.current;
		if (!current) return;
		if (!silent) setLoading(true);
		try {
			const res = await api.get(current, { hideLoader: true } as any);
			// Si mientras tanto cambió la URL, se descarta la respuesta vieja
			if (urlRef.current !== current) return;
			setData((res?.data ?? null) as T);
			setError(null);
		} catch (e: any) {
			setError(e?.response?.data?.message ?? "No se han podido cargar los datos.");
		} finally {
			if (urlRef.current === current) setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [url, load]);

	useEffect(() => {
		if (!options.pollMs || !url) return;
		const id = window.setInterval(() => {
			// No sondear con la pestaña oculta
			if (!document.hidden) load(true);
		}, options.pollMs);
		return () => window.clearInterval(id);
	}, [options.pollMs, url, load]);

	return { data, loading, error, reload: load, setData };
}

/** Mensaje de error legible de una respuesta de axios */
export function apiError(e: any, fallback = "No se ha podido completar la acción."): string {
	const data = e?.response?.data;
	if (data?.errors) {
		const first = Object.values(data.errors)[0];
		if (Array.isArray(first) && first[0]) return String(first[0]);
	}
	return data?.message ?? fallback;
}

/** Descarga un archivo de la API (para los CSV) */
export async function downloadFile(url: string, fallbackName: string) {
	const res = await api.get(url, { responseType: "blob", hideLoader: true } as any);
	const disposition: string = res.headers?.["content-disposition"] ?? "";
	const match = disposition.match(/filename="?([^";]+)"?/);
	// Si el navegador no deja leer la cabecera, nombre con la fecha de hoy
	const today = new Date().toISOString().slice(0, 10);
	const name = match?.[1] ?? fallbackName.replace(/\.csv$/, `-${today}.csv`);

	const href = URL.createObjectURL(res.data);
	const a = document.createElement("a");
	a.href = href;
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	URL.revokeObjectURL(href);
}

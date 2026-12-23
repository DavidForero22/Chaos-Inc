// src/components/profile/information/gallery/GalleryImage.tsx

import type { GalleryItem } from "../../../../types/gallery";

interface GalleryImageProps {
	item: GalleryItem;
	/** Ancho aproximado en pantalla, para elegir la miniatura */
	sizes: string;
	alt?: string;
}

/**
 * Las cartas ya son pequeñas y van tal cual. Roles, finales y extras usan las
 * miniaturas de /public/gallery ({nombre}-400.webp y {nombre}-800.webp); si
 * falta alguna, se carga la imagen original.
 */
export default function GalleryImage({
	item,
	sizes,
	alt = "",
}: GalleryImageProps) {
	const original = item.images[0];
	if (!original) return null;

	if (item.tab === "cards") {
		return <img src={original} alt={alt} loading="lazy" decoding="async" />;
	}

	const base = `/gallery/${original.split("/").pop()!.replace(/\.\w+$/, "")}`;

	return (
		<img
			key={original}
			src={`${base}-800.webp`}
			srcSet={`${base}-400.webp 400w, ${base}-800.webp 800w`}
			sizes={sizes}
			alt={alt}
			loading="lazy"
			decoding="async"
			onError={(e) => {
				const img = e.currentTarget;
				if (!img.hasAttribute("srcset")) return;
				img.removeAttribute("srcset");
				img.src = original;
			}}
		/>
	);
}

// src/components/ui/PageTitle.tsx
// Cabecera de página del archivo: título estrecho y antetítulo a máquina.

interface PageTitleProps {
	title: string;
	kicker?: string;
}

export default function PageTitle({ title, kicker }: PageTitleProps) {
	return (
		<header className="ar-cabecera">
			<h1 className="ar-titulo">{title}</h1>
			{kicker && <p className="ar-antetitulo">{kicker}</p>}
		</header>
	);
}

// src/components/character/Coin.tsx
// La moneda del juego. Es decorativa: la cantidad va siempre al lado.

export const Coin = ({ className }: { className?: string }) => (
	<svg viewBox="0 0 24 24" className={className} aria-hidden="true">
		<circle cx="12" cy="12" r="10" fill="#f2b829" stroke="#14100f" strokeWidth="2.4" />
		<circle cx="12" cy="12" r="6" fill="#ffdf7a" />
		<path d="M12 8.5V15.5" stroke="#14100f" strokeWidth="3" strokeLinecap="round" />
	</svg>
);

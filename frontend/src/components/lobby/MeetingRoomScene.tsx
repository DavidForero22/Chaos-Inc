// src/components/lobby/MeetingRoomScene.tsx
// La sala de reuniones por dentro, en perspectiva. Es solo decorado: la pizarra y la gente van encima.
// Izquierda: cristalera al pasillo. Fondo: pared con lo típico de una oficina. Derecha: ventanas a la calle.

import { memo } from "react";

const INK = "#16140f";

export const MeetingRoomScene = memo(function MeetingRoomScene({ className }: { className?: string }) {
	return (
		<svg
			className={className}
			viewBox="0 0 1000 440"
			preserveAspectRatio="xMidYMin slice"
			aria-hidden="true"
			stroke={INK}
			strokeWidth="3.5"
			strokeLinejoin="round"
			strokeLinecap="round"
		>
			<defs>
				<linearGradient id="mr-back" x2="0" y2="1">
					<stop offset="0" stopColor="#ffe384" />
					<stop offset="1" stopColor="#f2c03a" />
				</linearGradient>
				<linearGradient id="mr-left" x2="1" y2="0">
					<stop offset="0" stopColor="#a87a1f" />
					<stop offset="1" stopColor="#d9a637" />
				</linearGradient>
				<linearGradient id="mr-right" x2="1" y2="0">
					<stop offset="0" stopColor="#dcab3d" />
					<stop offset="1" stopColor="#b98a2a" />
				</linearGradient>
				<linearGradient id="mr-floor" x2="0" y2="1">
					<stop offset="0" stopColor="#3f5a5e" />
					<stop offset="1" stopColor="#5f7f82" />
				</linearGradient>
				<linearGradient id="mr-light" x2="0" y2="1">
					<stop offset="0" stopColor="#fffbe0" stopOpacity=".75" />
					<stop offset="1" stopColor="#fffbe0" stopOpacity="0" />
				</linearGradient>
				<linearGradient id="mr-sky" x2="0" y2="1">
					<stop offset="0" stopColor="#8fc4d6" />
					<stop offset="1" stopColor="#e3eee6" />
				</linearGradient>
				<clipPath id="mr-street">
					<path d="M782 92 860 66V296L782 270zM880 59 985 24V338L880 303z" />
				</clipPath>
				<clipPath id="mr-hall">
					<path d="M28 34 128 67V300L28 334z" />
				</clipPath>
			</defs>

			{/* Techo, con sus placas y dos pantallas de luz */}
			<path d="M0 0H1000L745 85H255z" fill="#efe6c6" />
			<path d="M155 0 335 85M330 0 418 85M500 0V85M670 0 582 85M845 0 665 85M96 32H904M170 57H830" stroke="#c9bc92" strokeWidth="2" />
			<path d="M352 20H452L463 57H390zM548 20H648L610 57H537z" fill="#fffdf0" />

			{/* Suelo de moqueta */}
			<path d="M255 312H745L1000 398V440H0V398z" fill="url(#mr-floor)" />
			<path d="M353 312 180 440M451 312 400 440M549 312 600 440M647 312 820 440M186 336H814M74 374H926" stroke="#34494d" strokeWidth="2" />

			{/* Pared del fondo */}
			<path d="M255 85H745V312H255z" fill="url(#mr-back)" />
			<path d="M390 57H463L540 312H300zM537 57H610L700 312H460z" fill="url(#mr-light)" stroke="none" />
			<path d="M255 300H745" strokeWidth="9" />
			<path d="M255 300H745" stroke="#fff3c4" strokeWidth="4" />

			{/* Cristalera al pasillo: enfrente se ven las ventanas de otras salas */}
			<path d="M0 0 255 85V312L0 398z" fill="url(#mr-left)" />
			<g clipPath="url(#mr-hall)">
				<path d="M20 20H140V350H20z" fill="#4b5a60" />
				<path d="M20 268 140 250V350H20z" fill="#8b5a34" />
				<path d="M34 92 72 100V212L34 220z" fill="#ffd64f" />
				<path d="M88 104 120 111V202L88 209z" fill="#ffd64f" />
				<path d="M44 220V176a9 9 0 0 1 18 0v40" fill="#2a3338" stroke="none" />
				<circle cx="53" cy="160" r="9" fill="#2a3338" stroke="none" />
				<path d="M96 206V180a7 7 0 0 1 15 0v24" fill="#2a3338" stroke="none" />
				<circle cx="103" cy="166" r="7" fill="#2a3338" stroke="none" />
				<path d="M20 190 90 30H112L20 250z" fill="#fff" fillOpacity=".18" stroke="none" />
			</g>
			<path d="M28 34 128 67V300L28 334zM80 51V316" fill="none" strokeWidth="5" />
			{/* La puerta, entreabierta */}
			<path d="M160 118 230 132V304L160 328z" fill="#2c383d" />
			<path d="M160 118 212 124V320L160 328z" fill="#8b5a34" />
			<path d="M172 140 200 143V206L172 208z" fill="#ffd64f" />
			<circle cx="203" cy="232" r="4" fill="#f6c62f" />

			{/* Ventanas a la calle, con las persianas a medias */}
			<path d="M745 85 1000 0V398L745 312z" fill="url(#mr-right)" />
			<g clipPath="url(#mr-street)">
				<path d="M770 0H1000V360H770z" fill="url(#mr-sky)" stroke="none" />
				<path d="M770 210V160H800V130H826V176H846V110H884V160H906V90H944V150H966V120H1000V360H770z" fill="#a9c1c4" stroke="none" />
				<path d="M770 250V206H796V186H830V220H858V170H900V214H926V188H962V230H1000V360H770z" fill="#6d8a92" stroke="none" />
				<path d="M806 200v44M816 200v44M872 184v60M886 184v60M940 202v60" stroke="#ffe38a" strokeWidth="4" strokeDasharray="5 9" />
				<path d="M770 104 1000 28M770 116 1000 42M770 128 1000 56M770 140 1000 70" stroke="#f3ead0" strokeWidth="7" />
			</g>
			<path d="M782 92 860 66V296L782 270zM880 59 985 24V338L880 303z" fill="none" strokeWidth="5" />
			<path d="M776 272 990 344" strokeWidth="9" />

			{/* Corcho con notas y reloj, a los lados de la pizarra */}
			<path d="M272 108H352V170H272z" fill="#b98245" />
			<g strokeWidth="2">
				<path d="M280 116h22v24h-22z" fill="#fffdf6" />
				<path d="M308 118h18v18h-18z" fill="#ff9d8a" />
				<path d="M332 115h14v26h-14z" fill="#fffdf6" />
				<path d="M286 146h20v16h-20z" fill="#a8d5dc" />
				<path d="M314 143h28v20h-28z" fill="#fffdf6" />
				<path d="M285 123h12M285 129h12M319 150h18M319 156h12" />
			</g>
			<circle cx="692" cy="134" r="25" fill="#fffdf6" />
			<path d="M692 134V117M692 134 704 140" />
			<path d="M692 113v2M692 153v2M671 134h2M711 134h2" strokeWidth="3" />

			{/* Archivador, planta y dispensador de agua */}
			<path d="M268 214h62v98h-62z" fill="#8fa3a6" />
			<path d="M330 214 342 208V304L330 312z" fill="#5f7276" />
			<path d="M268 214 280 208H342L330 214z" fill="#b5c4c5" />
			<path d="M268 246h62M268 279h62M292 228h14M292 261h14M292 294h14" />
			<path d="M286 208v-16h24v16z" fill="#c8281f" />
			<path d="M660 312 654 274H694L688 312z" fill="#b5532f" />
			<path d="M674 274C668 244 650 236 640 240 646 258 660 262 674 274ZM674 274C672 240 684 220 698 218 702 240 690 258 674 274ZM674 274C686 256 702 252 712 258 704 272 690 274 674 274Z" fill="#4d8a4a" />
			<path d="M368 238h34v74h-34z" fill="#f4f1e6" />
			<path d="M371 238V204q0-8 8-8h12q8 0 8 8v34z" fill="#9fd3e6" />
			<path d="M378 254h14v12h-14z" fill="#33424d" />

			{/* Velo claro: apaga color y trazo para que destaquen la gente y los botones, que llevan tinta negra */}
			<path d="M-5 -5H1005V445H-5z" fill="#d9d0b8" fillOpacity=".62" stroke="none" />
		</svg>
	);
});

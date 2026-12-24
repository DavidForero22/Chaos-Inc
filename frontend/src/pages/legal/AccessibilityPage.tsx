import { Link } from "react-router-dom";
import LegalLayout, { ContactLink } from "./LegalLayout";

export default function AccessibilityPage() {
	return (
		<LegalLayout title="Accesibilidad">
			<h2>Qué se busca</h2>
			<p>
				Que cualquiera pueda usar la web y jugar. La referencia son las pautas WCAG 2.2, nivel AA.
				Se cumplen en parte: abajo tienes lo que aún falla o no se ha comprobado.
			</p>

			<h2>Qué puedes hacer</h2>
			<ul>
				<li>Moverte por la web y jugar tus cartas solo con el teclado.</li>
				<li>Saltar el menú con el enlace «Saltar al contenido», que aparece al pulsar Tab.</li>
				<li>Cerrar las ventanas opcionales con la tecla Escape.</li>
				<li>
					Reducir las animaciones: se respeta la opción «reducir movimiento» de tu dispositivo. La
					animación de inicio se puede saltar.
				</li>
				<li>Ampliar el texto o usar la web en una pantalla estrecha.</li>
				<li>Ajustar o quitar el sonido desde el botón de configuración.</li>
			</ul>

			<h2>Qué puede dar problemas</h2>
			<ul>
				<li>
					<strong>Tiempo:</strong> los turnos y las respuestas a un ataque tienen un límite, para
					que nadie se quede esperando. Quien crea la sala puede dar hasta 120 segundos por turno;
					el tiempo para responder no se puede cambiar.
				</li>
				<li>
					<strong>Tablero en vertical:</strong> se puede jugar, pero se ve más pequeño que en
					horizontal.
				</li>
				<li>
					<strong>Lectores de pantalla:</strong> la web está preparada para ellos, pero todavía no
					se ha probado con uno una partida completa.
				</li>
			</ul>

			<h2>Si algo no te deja jugar</h2>
			<p>
				Escribe por <ContactLink /> y cuenta qué querías hacer, en qué página y con qué dispositivo
				o programa. Si prefieres aprender las reglas antes de empezar, están en{" "}
				<Link to="/how-to-play">Cómo jugar</Link>.
			</p>

			<h2>Cómo se ha comprobado</h2>
			<p>
				Con una revisión propia del 24 de diciembre de 2026: herramientas automáticas, teclado y
				distintos tamaños de pantalla. No la ha hecho una entidad externa.
			</p>
		</LegalLayout>
	);
}

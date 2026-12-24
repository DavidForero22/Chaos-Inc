import { Link } from "react-router-dom";
import { OWNER } from "../../data/app/legal";
import LegalLayout, { ContactLink } from "./LegalLayout";

export default function LegalNoticePage() {
	return (
		<LegalLayout title="Aviso legal">
			<h2>Quién está detrás</h2>
			<p>
				El titular de Chaos Resources es <strong>{OWNER}</strong>, un particular. Puedes escribirle
				por <ContactLink />.
			</p>
			<p>
				Es un proyecto de fin de ciclo de Desarrollo de Aplicaciones Web: es gratuito, no tiene
				publicidad ni compras y no hay ninguna empresa detrás.
			</p>

			<h2>Autoría</h2>
			<ul>
				<li>Ilustraciones de los roles: Danitron.</li>
				<li>Logros en estilo pixelado: Payasy.</li>
				<li>
					El resto de ilustraciones: {OWNER}, dibujadas a mano o generadas con inteligencia
					artificial.
				</li>
				<li>
					Fuentes Kalam, Londrina Solid y Mrs Saint Delafield, con licencia SIL Open Font License
					1.1, e iconos de la biblioteca React Icons.
				</li>
			</ul>
			<p>
				Cada dibujo pertenece a su autor: no lo reutilices sin su permiso. Encontrarás sus enlaces
				en <Link to="/know-more">Saber más</Link>.
			</p>
			<p>
				Las mecánicas se inspiran en el juego de mesa BANG!. Esa marca pertenece a sus titulares,
				que no participan en este proyecto ni lo respaldan.
			</p>

			<h2>Si algo vulnera tus derechos</h2>
			<p>
				Escribe por <ContactLink /> indicando qué contenido es, dónde está y por qué es tuyo. Se
				revisará y, si procede, se retirará.
			</p>

			<h2>Disponibilidad</h2>
			<p>
				El juego se ofrece tal como está. Puede tener errores, cambiar o dejar de funcionar, y no
				se garantiza que se conserven las cuentas ni el progreso. Los enlaces a otras webs llevan a
				páginas que no controla el titular.
			</p>
		</LegalLayout>
	);
}

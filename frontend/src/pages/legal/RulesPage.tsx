import { Link } from "react-router-dom";
import { MIN_AGE, OWNER } from "../../data/app/legal";
import LegalLayout, { ContactLink } from "./LegalLayout";

export default function RulesPage() {
	return (
		<LegalLayout title="Normas de uso">
			<h2>Para jugar</h2>
			<ul>
				<li>Tienes que tener al menos {MIN_AGE} años.</li>
				<li>Puedes entrar como invitado o crear una cuenta. Las dos opciones son gratuitas.</li>
				<li>Cuida tu contraseña y no compartas tu cuenta.</li>
			</ul>

			<h2>Qué no está permitido</h2>
			<ul>
				<li>Insultar, acosar o amenazar, también con el nombre de usuario.</li>
				<li>
					Nombres ofensivos, que suplanten a otra persona o que revelen datos personales de alguien.
				</li>
				<li>Hacer trampas, usar programas que jueguen por ti o aprovechar errores del juego.</li>
				<li>Abandonar partidas a propósito para perjudicar a los demás.</li>
				<li>Intentar entrar en cuentas ajenas, saturar el servidor o dañar el servicio.</li>
				<li>Enviar denuncias falsas.</li>
			</ul>
			<p>Mentir sobre tu rol durante la partida sí está permitido: en eso consiste el juego.</p>

			<h2>Denuncias y sanciones</h2>
			<p>
				Puedes denunciar a otro jugador desde su perfil o al terminar la partida. La administración
				lo revisa y, según la gravedad, puede cambiar un nombre, suspender la cuenta un tiempo o de
				forma indefinida, o borrarla. Si te suspenden, verás el motivo y la duración al intentar
				entrar.
			</p>
			<p>
				Si crees que es un error, escribe por <ContactLink /> con tu nombre de usuario y lo que
				ocurrió. Se volverá a revisar y se te dará una respuesta.
			</p>

			<h2>Irte cuando quieras</h2>
			<p>
				Puedes borrar tu cuenta desde el perfil en cualquier momento. En{" "}
				<Link to="/privacy">Privacidad y cookies</Link> se explica qué ocurre con tus datos.
			</p>

			<h2>El servicio</h2>
			<p>
				{OWNER} mantiene el juego de forma gratuita y puede cambiarlo, interrumpirlo o cerrarlo. Si
				las normas cambian de forma importante, se avisará en la web. Se aplica la ley española, sin
				quitarte los derechos que tengas como consumidor.
			</p>
		</LegalLayout>
	);
}

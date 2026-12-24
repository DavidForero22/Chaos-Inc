import { Link } from "react-router-dom";
import { HOSTING, MIN_AGE, OWNER } from "../../data/app/legal";
import LegalLayout, { ContactLink } from "./LegalLayout";

export default function PrivacyPage() {
	return (
		<LegalLayout title="Privacidad y cookies">
			<h2>En pocas palabras</h2>
			<p>
				Se guarda lo necesario para que puedas jugar. No hay publicidad, analítica ni rastreadores,
				y tus datos no se venden. El responsable es <strong>{OWNER}</strong>; puedes contactar por{" "}
				<ContactLink />.
			</p>

			<h2>Qué datos se guardan y para qué</h2>
			<ul>
				<li>
					<strong>Tu cuenta:</strong> nombre de usuario, correo, contraseña cifrada, personaje,
					fecha de alta y última conexión. Sirven para identificarte y darte el servicio.
				</li>
				<li>
					<strong>Google o Discord, si entras con ellos:</strong> su identificador de tu cuenta y tu
					correo. Tu nombre real y tu foto no se guardan.
				</li>
				<li>
					<strong>Tu actividad en el juego:</strong> partidas, estadísticas, experiencia, logros,
					cartas descubiertas y amistades.
				</li>
				<li>
					<strong>Moderación:</strong> denuncias entre jugadores, suspensiones y acciones de la
					administración, para mantener el juego seguro.
				</li>
				<li>
					<strong>Datos técnicos:</strong> tu dirección IP, para limitar los abusos, y registros de
					errores para arreglarlos.
				</li>
			</ul>
			<p>
				La cuenta y el juego se basan en prestarte el servicio que pides al registrarte. La
				moderación y los datos técnicos, en el interés legítimo de proteger el juego y a quienes
				lo usan.
			</p>

			<h2>Qué ven los demás</h2>
			<p>
				Tu nombre, personaje, nivel, logros, amigos y partidas son visibles para otros jugadores, y
				la clasificación la puede ver cualquiera. Tu correo solo lo ven tú y la administración. Usa
				un nombre que no te identifique si no quieres que te reconozcan.
			</p>

			<h2>Cuánto tiempo</h2>
			<ul>
				<li>
					<strong>Cuentas:</strong> hasta que las borres. Puedes hacerlo desde tu perfil, sin pedir
					permiso.
				</li>
				<li>
					<strong>Invitados:</strong> se anonimizan de forma automática pasadas unas 24 horas.
				</li>
				<li>
					<strong>Al borrar la cuenta</strong> se eliminan tu correo, tus accesos, tus logros y tus
					amistades. Las partidas, las denuncias y las acciones de la administración se conservan
					con un nombre anónimo.
				</li>
				<li>
					<strong>Denuncias:</strong> mientras hagan falta para moderar el juego.
				</li>
				<li>
					<strong>Registros de errores de la aplicación:</strong> 14 días.
				</li>
				<li>
					<strong>Copias de seguridad:</strong> 14 días. Lo que borres puede seguir en ellas hasta que
					caduquen.
				</li>
			</ul>

			<h2>Quién más interviene</h2>
			<ul>
				<li>
					<strong>Google y Discord</strong>, solo si eliges entrar con ellos. Tratan tus datos según
					sus propias políticas y pueden hacerlo fuera de la Unión Europea.
				</li>
				<li>
					<strong>Alojamiento:</strong>{" "}
					{HOSTING ??
						"la web todavía no tiene un servidor público. Aquí figurarán la empresa que la aloje, el país donde se guarden los datos y el plazo de los registros del servidor."}
				</li>
			</ul>

			<h2>Cookies y almacenamiento</h2>
			<p>
				Solo se usan cookies y almacenamiento del navegador necesarios para que la web funcione, y
				por eso no aparece un aviso pidiendo permiso:
			</p>
			<ul>
				<li>
					<strong>Cookies:</strong> la de sesión y la de seguridad de los formularios
					(XSRF-TOKEN), que caducan a las 2 horas sin actividad, y la de «recordarme», que dura
					hasta 400 días o hasta que cierres sesión.
				</li>
				<li>
					<strong>Almacenamiento del navegador:</strong> los datos básicos de tu sesión, la sala en
					la que estás, el volumen, las cartas que ya has visto, el último aviso cerrado y si ya
					viste la animación de inicio.
				</li>
			</ul>
			<p>Puedes borrarlos desde tu navegador; tendrás que volver a iniciar sesión.</p>

			<h2>Tus derechos</h2>
			<p>
				Puedes acceder a tus datos, corregirlos, borrarlos, pedir una copia, limitar su uso u
				oponerte a él. Corregir el nombre y borrar la cuenta se hace desde el perfil; para lo demás,
				escribe por <ContactLink /> con tu nombre de usuario. Tendrás respuesta en un mes como
				máximo. No envíes tu contraseña.
			</p>
			<p>
				Si crees que no se han respetado tus derechos, puedes reclamar ante la{" "}
				<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">
					Agencia Española de Protección de Datos
				</a>
				.
			</p>

			<h2>Edad</h2>
			<p>
				Hay que tener al menos {MIN_AGE} años. Si se detecta una cuenta de alguien menor, se
				borrará. Más detalles en las <Link to="/rules">normas de uso</Link>.
			</p>
		</LegalLayout>
	);
}

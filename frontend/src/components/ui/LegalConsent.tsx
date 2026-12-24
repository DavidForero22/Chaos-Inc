// Aviso junto a los botones que crean una cuenta. Se abre en otra pestaña para no perder el formulario.

import { MIN_AGE } from "../../data/app/legal";
import styles from "./Modals/ModalLayout.module.css";

export default function LegalConsent() {
	return (
		<p className={styles.legal}>
			Al crear una cuenta o entrar como invitado confirmas que tienes al menos {MIN_AGE} años y aceptas las{" "}
			<a href="/rules" target="_blank" rel="noopener">
				normas de uso
			</a>
			. Consulta también la{" "}
			<a href="/privacy" target="_blank" rel="noopener">
				política de privacidad
			</a>
			.
		</p>
	);
}

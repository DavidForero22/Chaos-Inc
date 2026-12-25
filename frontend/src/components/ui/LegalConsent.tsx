// Aviso junto a los botones que crean una cuenta. Se abre en otra pestaña para no perder el formulario.

import { MIN_AGE } from "../../data/app/legal";
import styles from "./Modals/ModalLayout.module.css";
import { RichText, TextLink } from "../../i18n/RichText.tsx";

export default function LegalConsent() {
	return (
		<p className={styles.legal}><RichText text="common:legalConsent.alCrearUnaCuentaOEntrar" values={{ MIN_AGE }} parts={[<TextLink href="/rules" target="_blank" rel="noopener" />, <TextLink href="/privacy" target="_blank" rel="noopener" />]} /></p>
	);
}

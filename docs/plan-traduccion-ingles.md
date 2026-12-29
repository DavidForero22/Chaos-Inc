# Plan de traducción al inglés — Chaos Resources

Plan para ofrecer la web pública en inglés británico sin perder los chistes, las referencias ni los dobles sentidos.

> Redactado el 2026-12-25 a partir del código de la rama `dev`. Las decisiones, el glosario y los 84 textos del [anexo](#anexo-los-84-textos-aprobados) están aprobados. Todavía no hay nada programado.

---

## 1. Decisiones aprobadas

| Tema | Decisión |
| --- | --- |
| **Humor** | Híbrido. La empresa sigue siendo española (Oswaldo, Jaén, UGT). Lo que hace gracia por sí solo se traduce; lo que depende de una serie, un refrán o un juego de palabras se sustituye por otro chiste. |
| **Variante** | Inglés británico (`en-GB`): *loo*, *bum bag*, *sacked*, *grey*, *licence* (sustantivo). |
| **Idiomas** | Español e inglés. En el selector, «Francés» pasa a ser «English». El español sigue siendo el idioma por defecto. |
| **Alcance** | Todo lo público, incluidas las notas de versiones: unas 10.000 palabras. |
| **Fuera** | Administración, banco de pruebas (`/pruebas/partida`), herramientas de depuración y registros de consola. |
| **Ilustraciones** | Se quedan en español. El rol en inglés aparece siempre como texto junto al dibujo. |
| **Nombres propios** | No se traducen. Se escribe «Baboncia», aunque la placa del dibujo diga «Baboncio». «La Agencia Preguntas» y «RUGE YA» se quedan igual. |
| **Sindicato** | El bando es *The Union* y cada jugador, *Union Rep*. No se usa *Unionist*, que en Reino Unido tiene un sentido político. |
| **«Hola, Don José»** | En inglés es un guiño a *Friends*. El dibujo debe servir para los dos idiomas: cinco compañeros en un sofá junto a la cafetera. |
| **Avisos y mantenimiento** | Campo opcional en inglés en la administración. Si está vacío, se muestra el español. Los motivos de suspensión siguen en el idioma en que se escriben. |
| **Descubrir el inglés** | Si el navegador no está en español, aparece una sola vez: *This site is also available in English*. No cambia el idioma por su cuenta. |

---

## 2. Criterio para el humor

Antes de traducir un texto, sigue este orden:

1. **¿La frase ya existe en inglés?** Se recupera el original; no se retraduce el doblaje.
2. **¿La gracia está en la situación?** Se traduce cuidando el ritmo.
3. **¿La gracia está en la palabra, el refrán o una referencia española?** Se escribe otro chiste.
4. **¿Es un nombre propio o sitúa la empresa en España?** Se queda.

Reglas:

- Un chiste nunca se explica entre paréntesis ni con una nota.
- El chiste nuevo debe encajar con el dibujo, con la condición del logro y con una longitud parecida.
- Las reglas del juego se traducen sin humor: descripciones de cartas, condiciones de logros y ayudas.
- Si una palabra enlaza dos textos, el enlace se mantiene. Ejemplos: *BIG SHOT* y las gafas *Big shot*; *Professional Bootlicker* y *Bootlicker with Bite*.
- Las notas de versiones conservan la voz de David: informal, en primera persona y sin pulir.

---

## 3. Glosario

| Español | Inglés | Nota |
| --- | --- | --- |
| Jefe | The Boss | Oswaldo es *he*; el jugador, *you*. |
| Secretario | The Secretary | Los textos sobre Gusi deben decir *he*. |
| Becaria | The Intern | Petrana es *she*, también en las noticias. |
| Sindicato / Sindicalista | The Union / Union Rep | Nunca *Unionist*. |
| Jefe Heredado, Interino, Jefe en funciones | Acting Boss | Tres nombres en español para un mismo cargo. |
| Estrés / Burnout / baja por estrés | Stress / Burnout / stress leave | |
| Alcance, rango, visión | Range | |
| Pasiva | Passive | |
| Carta caótica | Chaotic card | |
| Mazo / Mano / Descartar | Deck / Hand / Discard | |
| Turno / Ronda | Turn / Round | |
| Sala / Partida | Room / Match | |
| Despedido (rótulo) | Sacked | En las reglas, *eliminated*. |
| Logro / Galería / Clasificación | Achievement / Gallery / Leaderboard | |
| Otro jugador | they | Con jugadores reales, nunca *he* ni *she*. |

---

## 4. Situación técnica

No hay ningún sistema de idiomas: los textos están escritos dentro de los componentes y del servidor.

| Problema | Dónde | Solución |
| --- | --- | --- |
| El servidor redacta el registro de la partida en español y envía la misma frase a toda la mesa | [`RoomStateUpdated`](../backend/app/Events/RoomStateUpdated.php), [`lang/es/game.php`](../backend/lang/es/game.php) y quienes llaman a `__('game.…')` | Enviar una lista de `{ key, params }`; cada navegador escribe la frase. No vale traducir en el servidor: los *jobs* no saben el idioma de nadie |
| El nombre y el texto de cada carta se copian en la baraja (Redis) | [`DeckService`](../backend/app/Services/Game/Engine/DeckService.php), [`DebugService`](../backend/app/Services/Game/DebugService.php) | Resolver el texto por `card_id` en la respuesta a cada jugador, según el idioma de su petición |
| La galería oculta las cartas sin descubrir | [`CardHelper`](../backend/app/Support/CardHelper.php), [`GalleryService`](../backend/app/Services/GalleryService.php) | Los textos de las cartas siguen en el servidor, para que descripción y *lore* no lleguen al navegador antes de tiempo |
| El historial usa el nombre de carta de la base de datos | [`GameResource`](../backend/app/Http/Resources/GameResource.php) | Resolver por `cardId`. `cards.base_name` se queda en español para la administración |
| Nombres y *lore* de cartas repetidos | [`cards.php`](../backend/config/game/cards.php), [`perks.ts`](../frontend/src/data/game/perks.ts), [`cardNotifications.ts`](../frontend/src/data/game/cardNotifications.ts), [`useDisplayPerks.ts`](../frontend/src/hooks/game/players/useDisplayPerks.ts) | Una sola fuente por texto |
| Mensajes de error y validación dentro del código | [`Http/Requests`](../backend/app/Http/Requests), [`Exceptions`](../backend/app/Exceptions), servicios y controladores | Pasarlos a `lang/es` y `lang/en`. Ya existe `lang/en/validation.php`; falta el español |
| Listas creadas al cargar la página (logros, roles, finales, versiones) | [`src/data`](../frontend/src/data) | Guardar solo identificadores y leer el texto al pintar, para que el cambio de idioma sea inmediato |
| Fechas fijadas a `es-ES` | 6 archivos públicos | Una función común que use el idioma activo |
| Idioma de la página | [`index.html`](../frontend/index.html) | Actualizar `lang`, título y descripción al cambiar. La vista previa al compartir seguirá en español |
| El filtro de nombres solo tiene ocho insultos ingleses | [`moderation.php`](../backend/config/moderation.php) | Ampliar la lista y sus excepciones |

**Biblioteca propuesta:** `i18next` con `react-i18next`. Resuelve plurales y nombres intercalados, funciona fuera de los componentes (stores y hooks) y permite descargar solo el idioma en uso.

```text
frontend/src/locales/{es,en}/   common, game, achievements, guide, gallery, errors, changelog (.json)
backend/lang/{es,en}/           cards, gallery, messages, validation (.php)
```

El idioma se guarda en `ajustes`, junto al volumen ([`useSettingsStore`](../frontend/src/store/ui/useSettingsStore.ts)), y viaja en la cabecera `Accept-Language`. Un *middleware* acepta solo `es` y `en`; con cualquier otro valor usa `es`.

---

## 5. Fases

Cada fase se puede entregar por separado. Hasta el final de la fase 4, el selector no se activa en producción.

### Fase 1 · Limpiar el español

- [x] Corregir las [erratas](#6-erratas-del-español).
- [x] Unificar «Secretario» y «Secretariado», y los tres nombres del Jefe en funciones. Queda «Jefe en funciones»; la documentación técnica se cambia en la fase 5.
- [x] Dejar una sola lista de nombres de cartas en la web (`data/game/cards.ts`) y otra en el servidor (`cards.php`). El *lore* de las pasivas sigue en los dos lados: se resuelve en la fase 2, al servir los textos por identificador.

**Hecho cuando:** ningún nombre de carta se repite dentro de la web y las dos listas coinciden.

### Fase 2 · Montar los idiomas

- [x] Instalar `i18next` y mover los textos públicos a `locales/es`.
- [x] Cambiar el registro de la partida a `{ key, params }`, también en los *jobs*.
- [x] Resolver cartas, galería e historial por identificador.
- [x] Pasar los mensajes del servidor a `lang/es` y borrar las 14 frases de `game.php` que ya no usa nadie.
- [x] Adaptar fechas, orden alfabético y listas («A, B y C») al idioma activo.
- [x] Añadir una comprobación que falle si a un idioma le falta una clave o una variable.
- [x] Asegurar que una partida empezada antes de desplegar se sigue viendo bien.

**Hecho cuando:** la web en español se ve y funciona igual que antes, y no quedan textos públicos en los componentes.

### Fase 3 · Traducir lo neutro

- [x] Navegación, formularios, salas, perfil, estadísticas y configuración.
- [x] Reglas del juego: descripciones de cartas, condiciones de logros, guía de iconos y manual.
- [x] Errores y validación del servidor.
- [x] Textos para lectores de pantalla (`aria-label`, `alt`).
- [x] Piezas del editor de personaje.

**Hecho cuando:** se puede jugar una partida completa en inglés sin ver una frase en español, salvo los textos de humor.

### Fase 4 · Traducir el humor y activar el inglés

- [x] Cartas, logros, finales, errores y resto del [anexo](#anexo-los-84-textos-aprobados).
- [x] Cuerpo completo de las cuatro noticias de fin de partida y de los objetivos de rol.
- [x] Notas de versiones.
- [ ] Cotejar con la fuente las citas de *Deltarune*, *Metal Gear Solid V* y *Meet the Spy*.
- [x] Textos de la animación de inicio.
- [x] Activar el selector.
- [ ] Aviso *This site is also available in English*.
- [ ] Campo opcional en inglés para avisos y mantenimiento.
- [ ] Ampliar el filtro de nombres.

**Hecho cuando:** el inglés está disponible para todos y cada texto del anexo coincide con lo aprobado.

### Fase 5 · Imágenes y documentación

- [ ] Rehacer en los dos idiomas las capturas de [`guide/`](../frontend/public/guide): además de estar en español, muestran una interfaz antigua.
- [ ] En el esquema de distancias, cambiar «TÚ» por «YOU».
- [ ] Poner el rol en inglés junto a cada ilustración. Para la Becaria: *The Intern (below minimum wage)*.
- [ ] Actualizar en [ilustraciones-logros](ilustraciones-logros.es.md) el dibujo de «Hola, Don José», y tener en cuenta que «Ratón de Biblioteca» es *Bookworm*.
- [ ] Cambiar *Unionist* por *Union Rep* en la documentación inglesa y quitar del README que la interfaz está solo en español.

**Hecho cuando:** ninguna captura del manual está en el idioma equivocado.

### Fase 6 · Probar

- [ ] Partida real con jugadores en español y en inglés en la misma mesa: registro, avisos, laxante, sabotaje, desconexión y final.
- [ ] Cambiar de idioma a mitad de partida y recargar.
- [ ] Escritorio, móvil y pantallas bajas. Vigilar *Working From Home* y *Surprise Inspection* en las cartas, y *Taking Early Retirement* en el perfil.
- [ ] Lector de pantalla con la voz inglesa.
- [ ] Lectura de un hablante británico que no conozca el juego. Si pregunta qué significa un chiste, se reescribe.

**Hecho cuando:** no hay textos cortados ni mezclados y se han resuelto las notas del lector británico.

---

## 6. Erratas del español

| Archivo | Correcciones |
| --- | --- |
| [`cards.php`](../backend/config/game/cards.php) | caós → caos · Codigo → Código · terrorifica → terrorífica · podrias → podrías · traido → traído · «Mirad que pedazo» → «Mirad qué pedazo» · en linea → en línea · 10º → 10.ª · Resurección → Resurrección · «Esto si que» → «Esto sí que» |
| [`perks.ts`](../frontend/src/data/game/perks.ts) | traido · «que pedazo» · en linea · 10º |
| [`achievements.ts`](../frontend/src/data/app/achievements.ts) | cada dia → día · parecia → parecía · mas que → más que · tiburon → tiburón · «No se qué» → «No sé qué» · Despues → Después |
| [`gameResults.ts`](../frontend/src/data/game/gameResults.ts) | Quedate → Quédate |
| [`lang/es/game.php`](../backend/lang/es/game.php) | lejania → lejanía · almacen → almacén |
| [`GuestNameModal.tsx`](../frontend/src/components/lobby/GuestNameModal.tsx) | registrate → regístrate |

---

## 7. Riesgos

| Riesgo | Cómo se evita |
| --- | --- |
| Textos nuevos que solo se escriben en español | La comprobación de claves de la fase 2 |
| Un chiste que no hace gracia a un británico | Lectura externa en la fase 6 |
| Revelar cartas sin descubrir | Descripción y *lore* solo salen del servidor |
| Partidas en curso durante el despliegue | Aceptar los dos formatos del registro durante 24 h, lo que dura una sala |

---

## Anexo: los 84 textos aprobados

El texto español aparece a veces recortado; el completo está en el código. **Vía:** *Directo* (funciona al traducir), *Cita* (ya existe en inglés), *Nuevo* (chiste nuevo), *Igual* (no se traduce).

### Cartas (17)

| Español | Inglés | Vía | Nota |
| --- | --- | --- | --- |
| **Ataque**<br>Al contable le cayó una grapadora en la cabeza. | **Attack**<br>A stapler just happened to fall on the accountant’s head. | Directo | «Just happened» marca la falsa inocencia, que en español va en «le cayó». |
| **Té**<br>Te sientes tan británico que podrías robar artefactos egipcios. | **Tea**<br>You sip a nice cup of tea while the office falls apart around you. You feel so British you could walk off with an Egyptian artefact or two. | Directo | Con inglés británico el chiste mejora: ahora se ríe de quien lee. |
| **Evasión**<br>Si lo piensas bien, los impuestos son un ataque contra tu persona. | **Dodge**<br>If you think about it, tax is an attack on your person. | Nuevo | El doble sentido de «evasión» se conserva: «tax dodge» y «to dodge tax» son expresiones británicas corrientes. Por eso no sirve «Evasion» ni «Evade». |
| **Robo**<br>Pensaba que el nombre del tupper era el nombre del plato… | **Theft**<br>I thought the name on the lunchbox was the name of the dish… | Directo |  |
| **Escudo**<br>«¡Escudo para siempre, me rebota todo!» | **Shield**<br>“Shield on, no returns! Everything bounces off me!” | Nuevo | Viene de la película de Mortadelo y Filemón, que allí casi nadie conoce. «No returns!» es lo que gritan los niños británicos en el patio: mismo tono infantil. |
| **Laxante**<br>¡Código marrón, código marrón! | **Laxative**<br>Code brown! Code brown! | Directo | «Code brown» ya se usa en inglés justo para esto. |
| **Inspección Sorpresa**<br>Una presencia terrorífica ha entrado en la sala… | **Surprise Inspection**<br>A terrifying presence has entered the room… | Directo |  |
| **Viernes de Cañas**<br>Sin tele y sin cerveza, todos pierden la cabeza. | **Friday Pints**<br>No TV and no beer make everyone go crazy. | Cita | Los Simpson. Se parte de la frase inglesa original, sin intentar rimar como el doblaje. «Friday Pints» es el equivalente británico de las cañas. |
| **Sabotaje**<br>«¡Es que no quedaba más papel higiénico!» | **Sabotage**<br>“But we were out of loo roll!” | Directo |  |
| **Catalejo**<br>Ahh, por eso les llaman piratas informáticos… | **Spyglass**<br>Ohh, so that’s what they mean by software piracy… | Nuevo | En inglés un hacker no es un «pirata»; el pirata es quien copia programas. Hay que cambiar de crimen para salvar el chiste. |
| **Teletrabajo**<br>El único «trabajo» que has hecho es avisar por el chat de la empresa que estás en línea. | **Working From Home**<br>You’ve been playing for three hours, and the only “work” you’ve done is keep your chat status green. | Directo |  |
| **Recorte**<br>Te han recortado hasta la ropa… Esto sí que es un corte de manga. | **Cutbacks**<br>They’ve even cut your sleeves off. We’re not just short-staffed, we’re short-sleeved. | Nuevo | Es el texto más difícil: junta recorte de plantilla, manga cortada y gesto obsceno, con unas tijeras dibujadas. Se salvan los dos primeros; el gesto se pierde. |
| **Riñonera**<br>¡Mirad qué pedazo riñonera me he traído! Son las bragas de mi mujer. | **Bum Bag**<br>“Feast your eyes on this bum bag!” They’re my wife’s knickers. | Nuevo | «Bum» también es «culo»: el nombre de la carta ya prepara el remate. |
| **Suerte**<br>Es la 10.ª rifa de la oficina que has ganado este año. | **Luck**<br>That’s the tenth office raffle you’ve won this year. | Directo |  |
| **Monos Locos**<br>Monos entrenados en Gibraltar con un solo propósito: robar. | **Mad Monkeys**<br>Trained in Gibraltar with a single purpose: theft. Set them free and behold the art of pickpocketing at its finest. | Directo | El público británico conoce los monos de Gibraltar. «Mad Monkeys» repite sonido. |
| **Lanzapatatas 3000**<br>Un prototipo secreto que devoraba el 70% de los ingresos mensuales de la empresa. | **Spud Launcher 3000**<br>Heavy artillery: a secret prototype that swallowed 70% of the company’s monthly income. The spuds it fires are extremely dangerous. | Directo | «Spud» recuerda al «spud gun», el juguete británico que dispara patata. |
| **Resurrección**<br>El cura Don José Manuel ha traído de vuelta a tu compañero. Solo necesitaba un plus de transporte. | **Resurrection**<br>The divine power of Father José Manuel has blessed your colleague and brought them back to the company. All it took was a travel allowance. | Directo | El nombre español se queda: sitúa la empresa en España. |

### Logros (40)

| Español | Inglés | Vía | Nota |
| --- | --- | --- | --- |
| **El Lobo de Chaos Resources**<br>Ya no tendrás que revisar si te han puesto pegamento en tu taza de café. | **The Wolf of Chaos Resources**<br>No more checking your coffee mug for superglue every morning. | Cita | El lobo de Wall Street. |
| **Lamebotas Profesional**<br>Ser la mascota del profesor no te hacía mejor estudiante. | **Professional Bootlicker**<br>Being teacher’s pet didn’t make you a better student, just so you know. | Directo |  |
| **Jefazo del Año**<br>¿Evasión de impuestos, jornadas de 14 horas, maltrato laboral? No pienso hablar sin mi abogado. | **Boss of the Year**<br>Tax evasion, 14-hour days, workplace abuse? I’m not saying a word without my lawyer. | Directo |  |
| **Abajo con el Trabajo**<br>A nadie le parecía buena idea hacer una huelga japonesa. Se nota la cultura española… | **Down Tools**<br>Someone suggested protesting by working twice as hard. Funnily enough, nobody voted for it. You can tell we’re in Spain… | Nuevo | «Down tools» es dejar de trabajar en señal de protesta. La «huelga japonesa» es un mito español: en inglés hay que contar la idea en vez de nombrarla. |
| **Solo ante el Peligro**<br>Tus compañeros renunciaron en la batalla por el convenio, pero tú te quedaste hasta el final. | **High Noon**<br>Your comrades resigned from the fight for a better deal, but you stayed to the end like a hero. | Cita | Es el título original de la película, y el dibujo ya es un vaquero. «Resigned» conserva el doble sentido de «renunciaron». |
| **Heredero del Poder**<br>Podrás enchufar a tus primos, la tía Juana ya estaba insistiendo demasiado. | **Line of Succession**<br>You can finally get your cousins a job here. Aunt Juana was starting to get pushy. | Directo |  |
| **Sin Bolsillos**<br>No necesitas más que habilidad y mentalidad de tiburón. | **Empty Pockets**<br>Passives are overrated. All you need is skill and a shark mindset. | Directo | El dibujo es una cartera vacía. |
| **Suerte del Principiante**<br>En vez de tocarte la lotería, te ha tocado un logro en un juego web. | **Beginner’s Luck**<br>The stars aligned and, instead of the lottery, you won an achievement in a browser game. Chin up! | Directo |  |
| **Pecho de Hierro**<br>Que te lancen un microondas ya ni te afecta. | **Hard as Nails**<br>After all those years at the gym, having a microwave thrown at you barely registers. | Nuevo | «Iron Chest» suena a cofre. |
| **Invencible**<br>Tienes el ojo del tigre o simplemente mucha suerte. | **Invincible**<br>Either you’ve got the eye of the tiger or you’re just very lucky. | Cita | Rocky III. |
| **BIG SHOT**<br>¡¡¡¡MIRA CÓMO VUELO, MADRE!!!! | **BIG SHOT**<br>WATCH ME FLY, MAMA!!!! | Cita | Deltarune. No he podido confirmar la frase exacta: hay que cotejarla con el juego. Las gafas «De pez gordo» pasan a «Big shot» para mantener el vínculo. |
| **Desgraciado Mal-pagado**<br>No sé qué decirte, tienes una suerte horrible. | **Poor Sod, Poorly Paid**<br>Honestly… I don’t know what to tell you. Your luck is awful. | Nuevo | No hay referencia que respetar; se recupera el insulto con ritmo. |
| **Empleado en Prácticas**<br>Parece que le estás cogiendo el gusto a esta empresa. | **On Work Experience**<br>Looks like this company is growing on you. | Directo | «Work experience» son las prácticas en británico. No usar «Intern»: se confundiría con la Becaria. |
| **Empleado Indefinido**<br>Ya te sabes de memoria las plantas en las que el baño está averiado. | **Permanent Fixture**<br>You know by heart which floors have a broken toilet. | Nuevo | Significa «parte del mobiliario» y lleva dentro el «permanent» del contrato. Encaja con el dibujo previsto: el empleado fundido con su silla. |
| **La Respuesta**<br>La pregunta la tenía Recursos Humanos y la ha perdido. | **The Answer**<br>The answer to life, the universe and everything. HR had the question, and they’ve lost it. | Cita | Guía del autoestopista galáctico. |
| **Barra Libre**<br>Invita la empresa. Se descontará de tu nómina. | **Open Bar**<br>Drinks are on the company. The cost will come out of your wages. | Directo |  |
| **Ratón de Biblioteca**<br>Sal a tocar el césped: es verde, está fuera y no da logros. | **Bookworm**<br>Nothing left to read. Go and touch some grass: it’s green, it’s outside and it doesn’t give achievements. | Directo | En inglés el animal es un gusano, y tu plantilla de dibujo pide un ratón. Basta con saberlo antes de dibujarlo. |
| **Despido Improcedente**<br>Hoy me han despedido. O quizá ayer. No lo sé. | **Unfair Dismissal**<br>I was sacked today. Or maybe yesterday, I don’t know. | Cita | El extranjero, de Camus. El título es el término legal británico exacto. |
| **Rencor Laboral**<br>Han pasado siete rondas. No lo has olvidado. | **Grievance Procedure**<br>Seven rounds have passed. You haven’t forgotten. | Nuevo | Así se llama en Reino Unido el trámite para presentar una queja laboral, y «grievance» también es un agravio que se guarda. |
| **Lamebotas con Dientes**<br>Nadie toca a tu jefe. Ese privilegio te lo reservas. | **Bootlicker with Bite**<br>Nobody touches your boss. That privilege is yours alone. | Directo | Debe compartir palabra con «Professional Bootlicker». |
| **Aniversario de la Empresa**<br>La tarta te la descuentan de la nómina. | **Company Anniversary**<br>On 19 February 2026, someone uploaded the first file. The cake is coming out of your wages. | Directo |  |
| **Política de Mesas Limpias**<br>Auditoría superada: no les queda ni un clip. | **Clear Desk Policy**<br>Audit passed: not a single paper clip left. | Directo | Término real de oficina. |
| **Moción de Censura**<br>¡Váyase, señor Oswaldo! ¡Váyase! ¡¡Chorizo!! | **Vote of No Confidence**<br>In the name of God, Mr Oswaldo, go! Go!! You crook!! | Nuevo | Aquí no hay quien viva no se conoce. «In the name of God, go» se atribuye a Cromwell y se usó contra Chamberlain en 1940: es el «Váyase» del Parlamento británico. |
| **Rebelión en la empresa**<br>Todos los empleados son iguales, pero algunos son más iguales que otros. | **Animal Firm**<br>All employees are equal, but some employees are more equal than others. | Nuevo | Rebelión en la granja es «Animal Farm». Cambiar «Farm» por «Firm» sale mejor que en español. |
| **Finiquito en el Retrete**<br>La carta de despido se la pasaste por debajo de la puerta. | **Career Down the Pan**<br>You slid the dismissal letter under the door. | Nuevo | «Down the pan» es irse al garete y, literalmente, por el váter. |
| **Alta Voluntaria**<br>El médico dijo reposo. Tú dijiste té. | **Against Medical Advice**<br>The doctor said rest. You said tea. | Nuevo | «Self-discharge» es el término literal, pero suena a otra cosa. |
| **Una de los Nuestros**<br>¡Podría ser cualquiera de nosotros! ¡Podrías ser tú! ¡Podría ser yo! | **One of Us**<br>She could be any one of us! She could be you! She could be me! She could even be… | Cita | Meet the Spy. El título pierde el guiño a Goodfellas, pero mantiene la idea del topo. Cotejar la frase con el vídeo. |
| **Así Me lo Pagas**<br>Le llevabas el café, la agenda y las culpas. | **This Is the Thanks I Get**<br>You took his calls, his coffee order and the blame. At least he signed your dismissal himself. | Nuevo | Un mismo verbo para dos cosas materiales y una que no, como en el original. |
| **El Hombre que Vendió al Mundo**<br>Yo soy tú, y tú eres yo. Llévate eso contigo, vayas donde vayas. | **The Man Who Sold the World**<br>I am you, and you are me. Carry that with you, wherever you go. | Cita | Bowie y Metal Gear Solid V. Las transcripciones varían: cotejar con la cinta del juego. |
| **Consecuencias imprevistas**<br>El empleado adecuado en la oficina equivocada puede marcar la diferencia. | **Unforeseen Consequences**<br>The right employee in the wrong office can make all the difference in the firm. | Cita | Half-Life. Se calca la estructura de la frase inglesa. |
| **Dos Expedientes, un Sello**<br>Eficiencia administrativa en estado puro. | **Two Birds, One Stamp**<br>Administrative efficiency at its purest. | Nuevo | De «two birds with one stone»: stone / stamp. |
| **¡El pastel es una mentira!**<br>Prometieron cena de empresa. | **The Cake Is a Lie!**<br>They promised us an office dinner. They only wanted to announce the redundancies in person! | Cita | Portal. |
| **¿Tú También, Bruto?**<br>Eran amigos. Compartían tupper. Y el quince de marzo, también el puñal. | **Et Tu, Brute?**<br>They were friends. They shared lunchboxes. And, on the Ides of March, the dagger too. | Cita | Shakespeare lo escribió en latín. |
| **Los Intocables de Recursos Humanos**<br>Ni una grapadora, ni una patata, ni un correo a las 19:59. Sospechoso. | **The Untouchables of HR**<br>Not one stapler, not one potato, not one email at 7:59 pm. Suspicious. | Cita |  |
| **Tres en Raya**<br>Hay una esponja que lleva veintiséis meses seguidos en la pared de su hamburguesería. | **Hat-Trick**<br>There’s a sponge who’s been on the wall of his burger joint for twenty-six months running. You’re on three. | Nuevo | El juego se llama «Noughts and Crosses», que no sugiere tres victorias. «Hat-trick», sí. |
| **Un Asalto Más**<br>Rocky también perdió la primera película. | **One More Round**<br>Rocky lost his first film too. And look at him: five more, and a flight of steps named after him. | Nuevo | «Round» es asalto, ronda de la partida y ronda de bar. |
| **Licencia para Despedir**<br>Nivel cero, cero, siete. El café, agitado, no removido. | **Licence to Fire**<br>Level double-oh seven. Coffee: shaken, not stirred. | Nuevo | «Fire» es despedir y disparar: el chiste gana. Con c, «Licence», en británico. |
| **Hola, Don José**<br>¿Pasó usted ya por contabilidad? Por contabilidad ya pasó. | **The One with Five Friends**<br>You five spend more time on the sofa by the coffee machine than at your desks. How do you all pay the rent? | Nuevo | Los payasos de la tele no se conocen. Se cambia por Friends, que titula así sus episodios y encaja con la condición. El dibujo pendiente pide payasos: ver las decisiones aprobadas. |
| **El Diablo Viste de Oficina**<br>Ese azul de tu corbata no es azul. Es el que quedaba en objetos perdidos. | **The Devil Wears Business Casual**<br>That blue on your tie isn’t just blue. It’s the one that was left in lost property. | Cita | El diablo viste de Prada. |
| **Creado por…**<br>En 1979 un programador escondió su nombre tras un punto gris. | **Created by…**<br>In 1979 a programmer hid his name behind a grey dot because the company wouldn’t credit him. There’s a dot here too. | Directo | Adventure, de Atari. «Grey», nunca «gray». |

### Finales (7)

| Español | Inglés | Vía | Nota |
| --- | --- | --- | --- |
| **¡EMPRESA APESTOSA EN CABEZA!**<br>Chaos Resources devora al resto de empresas, y su CEO devora un bocata de lomo. | **STINKING FIRM TOPS THE TABLE!**<br>Chaos Resources devours the competition, while its CEO, Oswaldo Calzas, devours a pork loin baguette. | Directo | Titular de tabloide. El verbo repetido tiene que repetirse también en inglés. |
| **Guarromán, Jaén**<br>El hito comercial más exitoso en la historia de Guarromán, Jaén. | **Guarromán, Jaén**<br>…the greatest commercial success in the entire history of Guarromán, a small town in Jaén. | Igual | El pueblo se queda. Se pierde lo de «guarro», pero «a small town» conserva la gracia de un éxito mundial muy local. |
| **¡CHAOS RESOURCES CIERRA SUS PUERTAS!**<br>El establecimiento fue comprado por una cadena de kebabs. | **CHAOS RESOURCES SHUTS UP SHOP!**<br>The abandoned premises were bought by a kebab chain. | Directo |  |
| **¡BECARIA CUALQUIERA SE ADUEÑA DE UNA EMPRESA!**<br>«¡Pues ahora pienso montar mi propia empresa, con casinos y f\*rcias! Es más, paso de la empresa.» | **RANDOM INTERN TAKES OVER ENTIRE COMPANY!**<br>“I’m gonna go build my own company, with blackjack and h\*\*kers! In fact, forget the company!” | Cita | Bender, de Futurama. «Casinos y furcias» es del doblaje: en inglés tiene que decir «blackjack». |
| **¡NUNCA PASA NADA!**<br>También en la sección del tiempo: Nublado | **NOTHING EVER HAPPENS!**<br>Also in the weather section: Cloudy | Cita | El meme inglés dice exactamente «Nothing ever happens». |
| **La Agencia Preguntas**<br>Edición de cierre | **La Agencia Preguntas**<br>Late edition | Igual | Es tu grupo de amigos: nombre propio, no se traduce. |
| **RUGE YA · UGT**<br>Taza del Jefe, ordenador de la Becaria y camiseta del Sindicato | **RUGE YA · UGT** | Igual | Forman parte de los dibujos, que se quedan en español. |

### Errores (9)

| Español | Inglés | Vía | Nota |
| --- | --- | --- | --- |
| **Dale al freno, madaleno**<br>¡No seas cotilla y créate una cuenta! | **Take a chill pill, Bill**<br>Don’t be nosy: create an account! | Nuevo | Frenazo con rima interna. |
| **Llegas tarde.**<br>Quien se fue a Sevilla perdió su silla. | **You’re late.**<br>You snooze, you lose. | Nuevo | Mismo sentido, también rimado. |
| **Ni en nómina.**<br>Sello «Baja». …o que el casero nos haya cortado la luz. | **Not even on the payroll.**<br>Stamp: “Struck off”. …or the landlord may have cut off our electricity. | Nuevo | «Baja» no tiene equivalente único. «Struck off» es «eliminado del registro». |
| **Huele a café…**<br>…o que a alguien se le cayera el café en el servidor. | **Smells like coffee…**<br>…or someone may have accidentally spilt coffee on the server. | Directo |  |
| **Coge número.**<br>La paciencia es una virtud, agente. | **Take a ticket.**<br>Patience is a virtue, agent. | Directo |  |
| **¿Tienes un gemelo?**<br>¡Decídete en qué sala vas a jugar y deja de hacer tonterías! | **Got a twin?**<br>Pick a room and stop messing about! | Directo |  |
| **Confidencial.**<br>Aquí solo hay fotos de pingüinos y babuinos. | **Confidential.**<br>Don’t worry, there’s nothing here but photos of penguins and baboons. | Directo |  |
| **¿Seguro que existía?**<br>…o que nuestros servidores hayan volado por los aires. Sello «No consta». | **Are you sure it existed?**<br>…or our servers may have been blown sky-high. Stamp: “Not on file”. | Directo |  |
| **No nos mires así.**<br>Quizás la culpa no sea nuestra. | **Don’t look at us like that.**<br>It might not even be our fault. | Directo |  |

### Web y partida (11)

| Español | Inglés | Vía | Nota |
| --- | --- | --- | --- |
| **Sobrevive a la reestructuración**<br>La oficina es un campo de batalla | **Survive the restructuring**<br>The office is a battlefield | Directo | Es el lema que ya usa tu README en inglés. |
| **De los creadores de… Uhmm…**<br>La verdad es que soy programador backend, no game designer (?) | **From the creators of… Umm…**<br>Truth is, I’m a backend developer, not a game designer, lol | Nuevo | El «(?)» irónico es un código de foros hispanos: en inglés parece una errata. |
| **Los que más tragan**<br>Título de la clasificación | **Gluttons for Punishment**<br>Leaderboard title | Nuevo | «Tragar» es aguantar y engullir. La expresión inglesa junta las dos ideas. |
| **Manual del empleado**<br>Prohibido leerlo en horario laboral | **Employee handbook**<br>Not to be read during working hours | Directo |  |
| **¡¿Y el baño?!**<br>Preguntando al conserje… / Era el cuarto de las escobas. | **Where’s the loo?!**<br>Asking the caretaker… / That was the broom cupboard. | Nuevo |  |
| **Despedido**<br>Deja la grapadora donde estaba. | **Sacked**<br>Leave the stapler where you found it. | Directo | Más británico y más corto que «Dismissed». Es la palabra para todo el juego, salvo en «Licence to Fire». |
| **Principiante · Veterano · Prejubilado**<br>Rangos por nivel | **Newbie · Old Hand · Taking Early Retirement**<br>Level ranks | Nuevo | El tercero es el más largo: comprobar que cabe. |
| **¡ZAS! ¡PUM! ¡CRAC! ¡BONK! ¡ÑACA!**<br>Animación de inicio | **WHACK! BANG! CRACK! BONK! CHOMP!**<br>Intro animation | Nuevo | «BANG!» guiña de paso al juego de mesa original. |
| **maldecir a mis ancestros :)**<br>Nota de desarrollo de la portada | **cursing my ancestors :)**<br>Home page developer note | Directo |  |
| **Me cargué el servidor. Otra vez.**<br>«La madre que me parió» · «se me fue la pinza» · «Consejito de David» | **I broke the server. Again.**<br>“Bloody hell” · “I got carried away” · “A little tip from David” | Nuevo | Las notas de versiones se traducen con tu voz: informal, en primera persona, sin pulirlas. |
| **Mortadelo y Filemón · Los Delinqüentes**<br>Notas de versiones | **Mortadelo y Filemón · Los Delinqüentes** | Igual | Nombres propios. Basta con «a Mortadelo y Filemón comic poster» para situar al lector. |

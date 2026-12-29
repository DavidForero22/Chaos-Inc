🌐 **Español** · [English](achievements.md)

[⬅️ Volver al README](../README.es.md)

# Logros: cómo funcionan y cómo crear uno nuevo

Este documento explica el sistema de logros de Chaos Resources —dónde se define cada logro, cuándo se evalúa y cómo se notifica al jugador— y, sobre esa base, incluye una guía paso a paso para **crear logros nuevos**.

**Código fuente de referencia**

| Pieza | Archivo |
| --- | --- |
| Lógica de desbloqueo | [`AchievementService`](../backend/app/Services/Game/Engine/AchievementService.php) |
| Registro de logros en la base de datos | [`AchievementSeeder`](../backend/database/seeders/AchievementSeeder.php), [`Achievement`](../backend/app/Models/Achievement.php) |
| Punto de llamada (fin de partida) | [`GameFinalizationService::finalize`](../backend/app/Services/Game/Status/GameFinalizationService.php) |
| Punto de llamada (mitad de partida) | [`TurnService::advanceTurn`](../backend/app/Services/Game/Engine/TurnService.php) |
| Datos de presentación | [`frontend/src/data/app/achievements.ts`](../frontend/src/data/app/achievements.ts) |
| Imágenes | [`frontend/public/achievements/`](../frontend/public/achievements/) |

---

## Índice

1. [Visión general](#1-visión-general)
2. [Catálogo actual](#2-catálogo-actual)
3. [Cuándo y cómo se evalúan](#3-cuándo-y-cómo-se-evalúan)
4. [Persistencia](#4-persistencia)
5. [Notificación al jugador](#5-notificación-al-jugador)
6. [Dónde se ven los logros](#6-dónde-se-ven-los-logros)
7. [Guía: crear un logro nuevo](#7-guía-crear-un-logro-nuevo)
8. [Recetas según el tipo de logro](#8-recetas-según-el-tipo-de-logro)
9. [Lista de comprobación final](#9-lista-de-comprobación-final)
10. [Errores frecuentes](#10-errores-frecuentes)

---

## 1. Visión general

<p align="center">
  <img src="assets/achievements.png" alt="Logros en el perfil" width="820">
</p>

Un logro se compone de **tres piezas que viven en sitios distintos** y que se unen por un **identificador de texto** (`ach_…`):

```mermaid
flowchart LR
    ID["ID del logro<br/>ach_win_boss"] --- DB["Base de datos<br/>tabla achievements<br/>(solo el ID)"]
    ID --- LOGIC["Lógica de desbloqueo<br/>AchievementService.php<br/>(la condición)"]
    ID --- FRONT["Presentación<br/>achievements.ts<br/>(título, texto, imagen)"]
```

| Pieza | Qué contiene | Dónde |
| --- | --- | --- |
| **Registro** | Solo el ID. Es necesario por la clave foránea de la tabla de logros desbloqueados. | `achievements` (MySQL), poblada por `AchievementSeeder`. |
| **Condición** | Cuándo se concede. | `AchievementService` (PHP). |
| **Presentación** | Título, descripción, *lore*, imagen y si está activo. | `achievements.ts` (frontend). |

El backend **no conoce los textos ni las imágenes**; el frontend **no conoce las condiciones**. Si falta una de las tres piezas, el logro no funciona correctamente.

**Reglas generales del sistema**

- Solo los **usuarios registrados** pueden desbloquear logros. Los invitados se ignoran.
- Un logro se desbloquea **una sola vez** por usuario; si ya lo tenía, no se vuelve a notificar.
- Los logros de **fin de partida** solo se evalúan para quien **ha ganado** (el bloque está dentro de `if ($player['has_won'])`), salvo que el nuevo logro se coloque fuera de ese bloque.
- Los logros de la partida **no son retroactivos**: se conceden al jugar a partir de que existan. Los de [progreso](#logros-fuera-de-la-partida) sí: quien ya cumpla los recibe al entrar.
- Las partidas **canceladas** no evalúan logros.
- **Con bots se consiguen igual**, también jugando a solas. *¿Tú También, Bruto?* sigue pidiendo un amigo de verdad.
- Algunos se consiguen [fuera de la partida](#logros-fuera-de-la-partida).

---

## 2. Catálogo actual

46 logros, **todos activos**. Los 36 más recientes en publicarse usan un [icono provisional](#iconos-provisionales).

| ID | Título | Condición | Cuándo se evalúa |
| --- | --- | --- | --- |
| `ach_win_intern` | El Lobo de Chaos Resources | Ganar como Becaria (sin haber sido ascendida a Jefe). | Fin de partida |
| `ach_win_secretary` | Lamebotas Profesional | Ganar como Secretario (sin haber sido ascendido). | Fin de partida |
| `ach_win_boss` | Jefazo del Año | Ganar como Jefe original. | Fin de partida |
| `ach_win_unionist` | Abajo con el Trabajo | Ganar como Sindicalista. | Fin de partida |
| `ach_last_unionist` | Solo ante el Peligro | Ganar siendo el único Sindicalista vivo en una partida de 6 jugadores. | Fin de partida |
| `ach_inherited_boss` | Heredero del Poder | Ganar tras haber sido ascendido a jefe interino. | Fin de partida |
| `ach_no_passives` | Sin Bolsillos | Ganar sin haber equipado ninguna pasiva. | Fin de partida |
| `ach_no_defense` | Pecho de Hierro | Ganar sin haber esquivado ni bloqueado con escudo ningún ataque. | Fin de partida |
| `ach_one_hp` | Invencible | Ganar con 1 punto de vida restante. | Fin de partida |
| `ach_luck` | Suerte del Principiante | Robar carta extra con *Suerte* 3 turnos seguidos. | **Mitad de partida** |
| `ach_triple_kill` | BIG SHOT | Eliminar a 3 jugadores en una partida (se gane o no). | Fin de partida |
| `ach_failed_mass_attack` | Desgraciado Mal-pagado | Inspección que los 5 rivales de una mesa de 6 esquiven o bloqueen. | Fin de partida |
| `ach_play_10` | Empleado en Prácticas | Jugar 10 partidas (las canceladas no cuentan). | Fin de partida |
| `ach_play_25` | Empleado Indefinido | Jugar 25 partidas (las canceladas no cuentan). | Fin de partida |
| `ach_play_42` | La Respuesta | Jugar 42 partidas (las canceladas no cuentan). | Fin de partida |
| `ach_win_streak` | Tres en Raya | Ganar 3 partidas seguidas. Ni las canceladas ni las que abandonas cuentan ni cortan la racha. | Fin de partida |
| `ach_comeback` | Un Asalto Más | Ganar una partida después de perder 3 seguidas. | Fin de partida |

### Logros de hazañas

«Gana» significa aquí **ganar en combate**: una victoria por abandono del rival no los concede.

| ID | Título | Condición |
| --- | --- | --- |
| `ach_open_bar` | Barra Libre | Curar a 4 o más jugadores heridos con una sola carta de Cañas. |
| `ach_ghost_hours` | Despido Improcedente | Ganar estando eliminado, habiendo eliminado antes a alguien. |
| `ach_grudge` | Rencor Laboral | Eliminar al primer jugador que te causó estrés (se gane o no). |
| `ach_bodyguard` | Lamebotas con Dientes | Quitar 15 puntos de estrés en total a Jefes siendo Secretario. |
| `ach_empty_desk` | Política de Mesas Limpias | En un mismo turno, dejar sin cartas a 2 jugadores con Robo, Monos Locos o Sabotaje. |
| `ach_no_confidence` | Moción de Censura | Dar el golpe final al Jefe siendo Sindicalista. |
| `ach_collective_agreement` | Rebelión en la empresa | Ganar como Sindicalista en mesa de 6 con los tres vivos y conectados. |
| `ach_bathroom_layoff` | Finiquito en el Retrete | Eliminar a quien ha perdido el turno por tu Laxante, antes de que vuelva a jugar. |
| `ach_burnout_back` | Alta Voluntaria | Quedarse con 1 punto de vida y ganar terminando con 3 o más. |
| `ach_clean_hands` | Una de los Nuestros | Ganar como Becaria eliminando al Jefe y a nadie más. |
| `ach_fired_by_boss` | Así Me lo Pagas | Que el Jefe (o el jefe interino) te elimine siendo Secretario (se gane o no). |
| `ach_sold_world` | El Hombre que Vendió al Mundo | Ganar como Jefe original habiendo eliminado a tu propio Secretario. |
| `ach_middle_manager` | Consecuencias imprevistas | Ganar sin causar estrés, con 4 o más cartas de Robo, Laxante, Sabotaje o Recorte. |
| `ach_friend_fire` | ¿Tú También, Bruto? | Eliminar a alguien que esté en tu lista de amigos al terminar la partida (se gane o no). |
| `ach_untouchable` | Los Intocables de Recursos Humanos | Ganar sin recibir ni un punto de estrés. |
| `ach_group_raid` | Dos Expedientes, un Sello | Eliminar a 2 jugadores con una sola Inspección. |
| `ach_cake_lie` | ¡El pastel es una mentira! | Jugar Cañas y después Inspección en el mismo turno (se gane o no). |

### Logros fuera de la partida

| ID | Título | Condición | Cuándo se evalúa |
| --- | --- | --- | --- |
| `ach_company_birthday` | Aniversario de la Empresa | Conectarse el 19 de febrero (hora de Madrid), el día del primer commit del proyecto en 2026. | Al iniciar sesión y al cargar la web (`GET /me`) |
| `ach_library_rat` | Ratón de Biblioteca | Descubrir las 17 cartas: haberlas tenido en la mano alguna vez, sumando partidas terminadas (`user_discovered_cards`). No hace falta jugarlas. | Progreso |
| `ach_level_7` | Licencia para Despedir | Llegar al nivel 7 (2.145 puntos de experiencia). | Progreso |
| `ach_five_friends` | Hola, Don José | Tener 5 amigos. | Progreso |
| `ach_three_pieces` | El Diablo Viste de Oficina | Guardar un personaje con 3 piezas de las que hay que desbloquear. | Progreso |
| `ach_whole_shop` | ¡Calla y Coge mi Dinero! | Comprar todo lo que vende la [tienda](levels.es.md#piezas-de-monedas). Si después se añaden piezas, quien ya lo tenía lo conserva. | Progreso |
| `ach_secret_room` | Creado por… | Entrar en la habitación secreta (`/archivo`). Se llega por el punto gris de la esquina del edificio, en «Saber más». | Al entrar (`POST /me/secret-room`) |
| `ach_lunar_new_year` | En Números Rojos | Entrar en la web durante el Año Nuevo Chino: 5 días antes y 5 después. | Al iniciar sesión y al cargar la web (`GET /me`) |
| `ach_st_patrick` | La Olla de Oro | Entrar en la web durante San Patricio, del 8 al 17 de marzo. | Al iniciar sesión y al cargar la web (`GET /me`) |
| `ach_easter` | Sigue al Conejo Blanco | Entrar en la web durante la Pascua: 5 días antes y 5 después del domingo. | Al iniciar sesión y al cargar la web (`GET /me`) |
| `ach_halloween` | Truco o Contrato | Entrar en la web durante Halloween, del 26 de octubre al 4 de noviembre. | Al iniciar sesión y al cargar la web (`GET /me`) |
| `ach_christmas` | Qué Bello Es Currar | Entrar en la web durante la Navidad, del 22 al 31 de diciembre. | Al iniciar sesión y al cargar la web (`GET /me`) |

**Progreso** quiere decir `evaluateProgressAchievements`, que mira lo que ya está guardado: al entrar en la web, al abrir la galería, al guardar el personaje, al aceptar a un amigo, al comprar en la tienda y al terminar una partida.

Los días de cada fiesta los calcula [`Festivity`](../backend/app/Support/Festivity.php) con la fecha del servidor en hora de Madrid. Son los mismos en que se decora la web ([`festivities.ts`](../frontend/src/utils/festivities.ts)): si cambian en un sitio, hay que cambiarlos en el otro. Vuelven cada año y cuentan para el platino.

Están en `evaluateLoginAchievements`, `evaluateProgressAchievements` y `enterSecretRoom`, y llegan al navegador en el campo `newAchievements` de la respuesta.

### Piezas del personaje que se desbloquean

| Pieza | Se consigue con |
| --- | --- |
| Corona | Ganar una partida con cualquier rol (no es un logro) |
| Gorro de fiesta | `ach_company_birthday` |
| Sombrero de sheriff | `ach_last_unionist` |
| Gafas de pez gordo | `ach_triple_kill` |
| Gafas de empollón y cabeza con papada | `ach_library_rat` |
| Camisa hawaiana | `ach_open_bar` |
| Cara codiciosa | `ach_luck` |
| Cara herida | `ach_one_hp` |
| Cara triste | `ach_fired_by_boss` |
| Cara traumatizada | `ach_failed_mass_attack` |
| Cara empanada | `ach_no_defense` |
| Pasamontañas | `ach_clean_hands` |
| Puro | `ach_win_boss` |
| Parche | `ach_sold_world` |
| Patillas | `ach_play_25` |
| Bigote de manillar | `ach_no_confidence` |
| Uniceja | `ach_grudge` |
| Bata de laboratorio | `ach_middle_manager` |
| Mono de limpieza | `ach_empty_desk` |
| Peto de piquete | `ach_win_unionist` |
| Chaqueta Tang | `ach_lunar_new_year` |
| Chistera de duende | `ach_st_patrick` |
| Orejas de conejo | `ach_easter` |
| Máscara de espectro | `ach_halloween` |
| Suéter de Navidad | `ach_christmas` |
| Traje de billetes | `ach_whole_shop` |
| Cabeza de chad | Platino: todos los logros de la lista `all` de [`config/game/achievements.php`](../backend/config/game/achievements.php), menos los de `pending`. Si después se publica otro logro, quien ya la llevaba la conserva |

Los marcos que se ganan subiendo de nivel están en [levels.es.md](levels.es.md#marcos-por-nivel).

La lista que manda es `LOCKED`, en [`CharacterLook`](../backend/app/Support/CharacterLook.php): el servidor rechaza guardar una pieza sin ganar. `LOCKS`, en [`pieces.ts`](../frontend/src/components/character/pieces.ts), la repite para dibujar los candados. Si la administración retira un logro, su pieza vuelve a la básica.

Las marcas que se anotan durante la partida las escribe [`AchievementTracker`](../backend/app/Services/Game/Engine/AchievementTracker.php).

**Logros retirados:** `ach_dodge_master` (Eso No es de mi Departamento), `ach_advance_booking` (Reserva Anticipada), `ach_employee_manual` (Se Leyó el Manual), `ach_own_stapler` (Con tu Propia Grapadora) y `ach_boss_instinct` (A los Pelotas no se les Toca). Ya no se conceden ni se muestran, pero sus filas siguen en la base de datos de las instalaciones anteriores: quien los tuviera no pierde *extras* de la galería. No reutilices esos IDs.

### Iconos provisionales

Los logros sin dibujo definitivo usan un SVG sencillo con borde discontinuo en [`frontend/public/achievements/provisional/`](../frontend/public/achievements/provisional/). Para sustituir uno, guarda el dibujo en `frontend/public/achievements/` y cambia su `image` en [`achievements.ts`](../frontend/src/data/app/achievements.ts).

Las plantillas para dibujarlos están en [ilustraciones-logros.es.md](ilustraciones-logros.es.md).

### Dejar un logro sin publicar

Apunta su ID en la lista `pending` de [`config/game/achievements.php`](../backend/config/game/achievements.php) y ponle `active: false` en el frontend. Sus estadísticas se seguirán registrando, pero no se concederá.

---

## 3. Cuándo y cómo se evalúan

Hay **dos puntos de evaluación**:

```mermaid
flowchart TD
    subgraph FIN["Fin de partida"]
        F1["GameFinalizationService.finalize"] --> F2["recopila los datos de cada jugador<br/>playersData"]
        F2 --> F3["AchievementService.<br/>evaluateEndGameAchievements"]
    end
    subgraph MID["Mitad de partida"]
        M1["TurnService.advanceTurn<br/>(robo con Suerte)"] --> M2["AchievementService.<br/>evaluateMidGameAchievements"]
    end
    F3 --> OUT["Lista de logros nuevos:<br/>playerId, achievementId"]
    M2 --> OUT
    OUT --> EV["RoomStateUpdated<br/>achievement_notifications"]
```

### 3.1 Fin de partida: `evaluateEndGameAchievements`

Recibe la lista `$playersData` (una entrada por jugador que no abandonó) y el número total de jugadores. Por cada jugador registrado construye una lista `$achievementsToUnlock` y, al final, la compara con lo que el usuario ya tiene.

**Datos disponibles en cada elemento de `$playersData`:**

| Campo | Significado |
| --- | --- |
| `player_id`, `user_id` | Identificador del jugador en la sala y del usuario. |
| `is_guest` | Si es invitado (se ignora). |
| `display_name` | Nombre. |
| `has_won` | Si su bando ganó (el jefe interino cuenta como Jefe). |
| `role` | Rol original: `boss`, `secretary`, `intern`, `union`. |
| `acting_boss` | Si terminó como jefe interino. |
| `is_dead` | Si fue eliminado. |
| `remaining_hp` | Vida que le quedaba (`estrés máximo − estrés actual`). |
| `damage_dealt`, `damage_received`, `healing_done` | Daño causado, recibido y curación. |
| `cards_played`, `passives_played` | Cartas jugadas y pasivas equipadas. |
| `eliminations` | Jugadores que eliminó. |
| `dodged_attacks` | Ataques esquivados con la carta Evasión. |
| `dodged_or_defended` | `1` si esquivó o se defendió con Escudo al menos una vez; `0` si nunca. |
| `cards_stolen` | Cartas robadas. |
| `card_details` | Veces que jugó cada carta (`card_{id}` → número). |

Además se calcula una vez, antes del bucle, el número de Sindicalistas que siguen vivos (`$aliveUnionistsCount`).

### 3.2 Mitad de partida: `evaluateMidGameAchievements`

Para logros que se consiguen **durante** la partida, no al final. Recibe el ID del usuario y un **array de contexto** con lo que haga falta. Hoy solo lo usa la racha de *Suerte*:

```php
$newAchievements = app(AchievementService::class)
    ->evaluateMidGameAchievements((int) $userId, ['luck_streak' => $luckStreak]);
```

Dentro, cada logro es un bloque que mira el contexto, comprueba que el usuario **no lo tenga ya** y lo concede con `attach`. Devuelve los IDs de los logros nuevos.

Quien llama es responsable de **notificar** (emitir el evento con los logros). En el caso de *Suerte*, `TurnService` los incluye en el `RoomStateUpdated` que ya emite al robar una carta extra.

---

## 4. Persistencia

| Tabla | Contenido |
| --- | --- |
| `achievements` | Catálogo: `id` (cadena, clave primaria) y marcas de tiempo. |
| `achievement_user` | Logros desbloqueados: `user_id`, `achievement_id`, `unlocked_at`. **Única** por `(user_id, achievement_id)`. |

`achievement_user.achievement_id` es una **clave foránea** hacia `achievements.id`. Por eso **el ID debe existir en `achievements` antes de poder concederse**: si no, la inserción falla.

El desbloqueo de fin de partida hace:

1. Consulta qué logros de la lista ya tiene el usuario.
2. Se queda con los **nuevos** (`array_diff`).
3. Los guarda con `syncWithoutDetaching` (no borra los que ya tenía) con `unlocked_at = now()`.
4. Añade cada nuevo logro a la lista de respuesta `{ playerId, achievementId }`.

---

## 5. Notificación al jugador

```mermaid
sequenceDiagram
    participant S as Servidor
    participant WS as Reverb
    participant C as Cliente del jugador
    participant O as Clientes de los demás

    S->>WS: RoomStateUpdated con achievement_notifications
    WS-->>C: evento
    C->>C: toast "¡Logro desbloqueado!" y lo guarda para la pantalla final
    WS-->>O: evento
    O->>O: línea en el registro: "X ha desbloqueado el logro Y"
```

El evento `RoomStateUpdated` lleva un campo `achievement_notifications`:

```json
"achievement_notifications": [ { "playerId": "12", "achievementId": "ach_win_boss" } ]
```

En el frontend, [`useGameSockets`](../frontend/src/hooks/game/network/useGameSockets.ts) procesa cada elemento:

- Si es **del propio jugador**: muestra un aviso emergente (`AchievementNotification`, ~5 s) con la imagen, el título y la descripción, y lo guarda en `matchAchievements` para listarlo en la **pantalla de fin de partida**.
- Si es **de otro jugador**: añade una notificación y una línea al registro de la partida («*Ana ha desbloqueado el logro "…"*»).

Para ambos casos, el título y la imagen se buscan en `ACHIEVEMENTS` por el ID. Si el ID no existe allí, se muestra el propio ID y la imagen de relleno.

---

## 6. Dónde se ven los logros

| Lugar | Comportamiento |
| --- | --- |
| **Perfil** (`ProfileAchievements`) | Cuadrícula de pegatinas. Desbloqueados: imagen, fecha y descripción. Bloqueados: imagen apagada, descripción y texto de ambiente. Los `active: false` (hoy ninguno) aparecen como «Próximamente…». El **porcentaje** de completado y el marco (`HonorFrame`: sin rango, cobre, plata, oro y platino, cada uno con más adornos) se calculan solo sobre los logros **activos** en `getAchievementProgress`. Con todos conseguidos aparece además la copa de platino (`PlatinumTrophy`) junto al nombre. |
| **Aviso en partida** | Toast al desbloquear (ver arriba). |
| **Pantalla de fin de partida** | Lista de los logros obtenidos en esa partida. |
| **Galería (extras)** | Los *extras* se desbloquean al **acumular un número de logros** (`achievements_required` en `config/gallery.php`: 3, 6, 9, 12, 18, 24 y 30, de los 46 que hay). Se cuentan todas las filas de `achievement_user`. |
| **Administración** | El modal de edición de usuario permite activar o quitar logros a mano (los activos del frontend). `PUT /users/{user}` con `activeAchievements` **sincroniza** la lista con fecha actual para los nuevos. |

> Al añadir logros nuevos **activos**, el 100 % del perfil exige conseguirlos también, y los *extras* de la galería se quedan como están (el último pide 30): si cambia mucho el número de logros, reajústalos en `config/gallery.php`.

---

<p align="center">
  <img src="../frontend/public/achievements/ach_1.webp" alt="Logro 1" width="110">
  <img src="../frontend/public/achievements/ach_2.webp" alt="Logro 2" width="110">
  <img src="../frontend/public/achievements/ach_3.webp" alt="Logro 3" width="110">
  <img src="../frontend/public/achievements/ach_4.webp" alt="Logro 4" width="110">
</p>

## 7. Guía: crear un logro nuevo

Ejemplo guía: desbloquear *BIG SHOT* (`ach_triple_kill`, «Elimina a 3 jugadores en una misma partida»). Los pasos son los mismos para cualquier logro.

### Paso 1: elegir el ID y registrarlo en la base de datos

El ID es una cadena en minúsculas con prefijo `ach_` (por ejemplo `ach_triple_kill`). **Una vez publicado, no se cambia** (queda guardado en `achievement_user`).

Añádelo a la lista `all` de [`config/game/achievements.php`](../backend/config/game/achievements.php), que es la que guarda `AchievementSeeder` y la que pide el platino:

```php
'all' => [
    // …
    'ach_one_hp',
    'ach_mi_nuevo_logro',   // ← nuevo
],
```

Y ejecútalo (usa `insertOrIgnore`, por lo que es seguro repetirlo):

```bash
# En local
php artisan db:seed --class=AchievementSeeder

# Con Docker
docker compose exec backend php artisan db:seed --class=AchievementSeeder
```

> En despliegues con Docker, el *entrypoint* ejecuta `migrate --force --seed` en cada arranque, así que un redespliegue ya registra los IDs nuevos.

### Paso 2: escribir la condición en `AchievementService`

Elige el punto de evaluación:

- **Fin de partida** → `evaluateEndGameAchievements` (la mayoría de logros).
- **Mitad de partida** → `evaluateMidGameAchievements` (logros que deben saltar en el momento).

Para *BIG SHOT* (fin de partida), tras el bloque `if ($player['has_won']) { … }` y **antes** del código que guarda los desbloqueos, para que cuente aunque el jugador pierda:

```php
// BIG SHOT: 3 eliminaciones en la misma partida (gane o pierda)
if ((int) ($player['eliminations'] ?? 0) >= 3) {
    $achievementsToUnlock[] = 'ach_triple_kill';
}
```

El resto (comprobar si ya lo tenía, guardarlo y devolverlo para notificar) ya lo hace el método. **No hace falta tocar nada más del backend** para logros de fin de partida basados en datos que ya existen en `$playersData`.

> Si el logro debe contar **solo si se gana**, colócalo **dentro** del bloque `if ($player['has_won'])`.

### Paso 3: describirlo en el frontend

En [`data/app/achievements.ts`](../frontend/src/data/app/achievements.ts), añade o edita la entrada con el mismo ID:

```ts
{
    id: "ach_triple_kill",
    get title() { return t("achievements:achievements.ach_triple_kill_title"); },
    get technicalDescription() { return t("achievements:achievements.ach_triple_kill_technicalDescription"); },
    get lore() { return t("achievements:achievements.ach_triple_kill_lore"); },
    image: "/achievements/ach_11.webp",
    active: true,
},
```

Los tres textos se escriben en `frontend/src/locales/es/achievements.json` (y en los demás idiomas que haya). `bun run check:texts` avisa si falta alguno.

| Campo | Descripción |
| --- | --- |
| `id` | Idéntico al del backend. |
| `title` | Nombre visible. |
| `technicalDescription` | Qué hay que hacer, redactado como instrucción clara (se muestra en bloqueado y desbloqueado). |
| `lore` | Texto de ambientación humorístico. |
| `image` | Ruta pública de la imagen. |
| `active` | `true` cuando la condición ya funciona. Con `false` se muestra como «Próximamente…» y no cuenta para el porcentaje del perfil ni aparece en el modal de administración. |

El **orden** del array es el orden de las pegatinas en el perfil.

### Paso 4: añadir la imagen

Coloca la imagen en [`frontend/public/achievements/`](../frontend/public/achievements/). La que se usa es la indicada en `image` (los logros actuales siguen el patrón `ach_N.webp`). Mientras no exista, se puede usar `ach_placeholder.webp`. Los archivos `*_big.png` y `*_sketch.*` que hay en la carpeta no los referencia hoy ningún código.

### Paso 5: probar

Hay varias formas de probarlo sin jugar docenas de partidas:

1. **Sala de depuración** (`is_debug`, solo administradores): con las herramientas del tablero puedes modificar estrés, matar jugadores y **forzar una victoria** (`room_actions.force_win`), lo que ejecuta la finalización completa (incluidos los logros) con el estado actual.
2. **Panel de administración:** puedes asignar o quitar el logro a un usuario para ver cómo se muestra en el perfil sin conseguirlo.
3. **Revisa la tabla** `achievement_user` tras la partida.

Recuerda que se necesita un **usuario registrado** (no invitado), que la partida **termine con ganador** (las canceladas no evalúan logros) y, para logros de ganador, que ese usuario esté en el bando ganador.

---

## 8. Recetas según el tipo de logro

### 8.1 Basado en datos que ya existen

Si el dato está en la tabla de [3.1](#31-fin-de-partida-evaluateendgameachievements), basta una condición (como *BIG SHOT* arriba). Otros ejemplos:

```php
// Sanador: curar 5 o más puntos de estrés en una partida
if ((int) ($player['healing_done'] ?? 0) >= 5) {
    $achievementsToUnlock[] = 'ach_healer';
}

// Ladrón: robar 4 cartas o más
if ((int) ($player['cards_stolen'] ?? 0) >= 4) {
    $achievementsToUnlock[] = 'ach_thief';
}
```

### 8.2 Que necesita un dato nuevo

Si la condición usa algo que el sistema aún no mide (por ejemplo, *Desgraciado Mal-pagado*: «ataque masivo en partida de 6 que todos esquiven o bloqueen»):

1. **Inicializa** la estadística en el hash `stats` del jugador al crear la partida ([`LiveGameService::assignRolesAndCards`](../backend/app/Services/Game/LiveGameService.php)): `'failed_mass_attack' => 0`.
2. **Increméntala** donde ocurre el hecho (en este caso, al resolver el ataque masivo en `GameReactionService` / `ResolveMultiAttackJob`, cuando no hubo ningún daño).
3. **Inclúyela en `$playersData`** en [`GameFinalizationService::finalize`](../backend/app/Services/Game/Status/GameFinalizationService.php), junto al resto de campos: `'failed_mass_attack' => (int) ($pStats['failed_mass_attack'] ?? 0)`.
4. **Evalúala** en `evaluateEndGameAchievements` como en la receta anterior.

### 8.3 Basado en el historial del usuario

Para logros acumulativos («Juega 10 partidas»), la condición consulta MySQL en lugar de la partida actual:

```php
// Requiere: use App\Models\GameUser;
// Empleado en Prácticas: 10 partidas jugadas
$gamesPlayed = GameUser::where('user_id', $user->id)->count() + 1; // +1: la partida actual aún no está guardada
if ($gamesPlayed >= 10) {
    $achievementsToUnlock[] = 'ach_play_10';
}
```

> **Importante:** `evaluateEndGameAchievements` se ejecuta **antes** de `GameService::createGame` en `finalize`, así que la partida en curso **todavía no está en la base de datos**; de ahí el `+ 1`. Decide también si las partidas **canceladas** cuentan (`game_user` las incluye) y si el logro debe exigir haber ganado.

### 8.4 Que salta durante la partida

Siguiendo el ejemplo de *Suerte*:

1. En `evaluateMidGameAchievements`, añade un bloque que lea el contexto que necesites, compruebe que el usuario no lo tiene ya y lo conceda con `attach`, devolviendo el ID:

   ```php
   if (($context['luck_streak'] ?? 0) >= 3) {
       $achievementId = 'ach_luck';
       $alreadyHas = $user->achievements()->where('achievements.id', $achievementId)->exists();

       if (!$alreadyHas) {
           $user->achievements()->attach($achievementId, ['unlocked_at' => now()]);
           $unlocked[] = $achievementId;
       }
   }
   ```

2. **Llámalo desde el punto del juego donde ocurre el hecho**, solo para usuarios registrados (`is_guest` falso), pasando el contexto.
3. **Emite la notificación tú mismo**: crea el evento `RoomStateUpdated` incluyendo en `achievementsUnlocked` el array `[ ['playerId' => $pid, 'achievementId' => $id] ]` (es el cuarto parámetro del constructor). Si no lo emites, el logro se guarda en silencio y el jugador no recibe aviso.

---

## 9. Lista de comprobación final

- [ ] ID `ach_…` único y en minúsculas.
- [ ] Añadido a la lista `all` de `config/game/achievements.php` y *seeder* ejecutado.
- [ ] Condición escrita en `evaluateEndGameAchievements` o `evaluateMidGameAchievements`.
- [ ] Si necesita datos nuevos: estadística inicializada, incrementada e incluida en `$playersData`.
- [ ] Si es a mitad de partida: se emite `RoomStateUpdated` con `achievementsUnlocked`.
- [ ] Entrada en `achievements.ts` con el **mismo ID**, textos e imagen, y `active: true`.
- [ ] Imagen en `public/achievements/`.
- [ ] Probado con un usuario **registrado**, en una partida terminada (no cancelada).
- [ ] Documentado en el apartado «Catálogo actual» si se mantiene esta guía.

---

## 10. Errores frecuentes

| Síntoma | Causa probable |
| --- | --- |
| Error de clave foránea al terminar la partida. | El ID no está en la tabla `achievements`: falta ejecutar el *seeder*. |
| El logro nunca se concede. | El usuario es invitado, la partida se canceló, el jugador no ganó (si el bloque está dentro de `has_won`) o la condición usa un dato que no está en `$playersData`. |
| Se concede pero **no hay aviso** ni título en el perfil. | Falta la entrada en `achievements.ts` o el ID difiere (se muestra el ID y la imagen de relleno). |
| Aparece como «Próximamente…». | La entrada tiene `active: false`. |
| Se concede dos veces el mismo logro. | No debería: `achievement_user` es único. Si ocurre, revisa que no se use `attach` sin comprobar antes que no lo tiene. |
| Un logro acumulativo se concede una partida tarde. | Se olvidó el `+ 1` por no estar aún guardada la partida actual. |
| El logro de mitad de partida no avisa. | No se incluyó en el `RoomStateUpdated` (cuarto parámetro). |
| Los cambios del servidor no se ven. | Reiniciar `backend`, `worker` y `reverb` (procesos de larga duración); en el frontend, recompilar. |

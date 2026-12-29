🌐 **Español** · [English](levels.md)

[⬅️ Volver al README](../README.es.md)

# Sistema de niveles y experiencia

Este documento explica cómo ganan experiencia (XP) los jugadores de Chaos Resources, cómo se convierte esa experiencia en un nivel, dónde se muestra y cómo modificar las reglas.

**Código fuente de referencia**

| Pieza | Archivo |
| --- | --- |
| Reglas de XP y fórmula de niveles (backend) | [`ExperienceService`](../backend/app/Services/Game/Engine/ExperienceService.php) |
| Concesión de XP al terminar una partida | [`GameFinalizationService::finalize`](../backend/app/Services/Game/Status/GameFinalizationService.php) |
| Evento de resumen de XP | [`GameFinalized`](../backend/app/Events/GameFinalized.php) |
| Fórmula de niveles (frontend, copia) | [`frontend/src/utils/experience.ts`](../frontend/src/utils/experience.ts) |
| Tipos del resumen | [`frontend/src/types/xp.ts`](../frontend/src/types/xp.ts) |
| Dónde se almacena | Columna `users.total_xp` ([migración](../backend/database/migrations/0001_01_01_000000_create_users_table.php)) |

---

## Índice

1. [Visión general](#1-visión-general)
2. [Cómo se gana experiencia](#2-cómo-se-gana-experiencia)
3. [La curva de niveles](#3-la-curva-de-niveles)
4. [Qué ocurre al terminar una partida](#4-qué-ocurre-al-terminar-una-partida)
5. [Dónde se muestra el nivel](#5-dónde-se-muestra-el-nivel)
6. [La API de `ExperienceService`](#6-la-api-de-experienceservice)
7. [Guía: modificar el sistema](#7-guía-modificar-el-sistema)

---

## 1. Visión general

<p align="center">
  <img src="assets/leaderboard.png" alt="Clasificación por experiencia" width="820">
</p>

- Cada usuario registrado tiene un **total de experiencia acumulada** (`users.total_xp`). Es lo único que se guarda.
- **El nivel no se almacena: se calcula** a partir de `total_xp` cada vez que hace falta, con una fórmula determinista. Por eso, cambiar la fórmula cambia al instante el nivel de todos los usuarios, sin migraciones.
- El **nivel máximo es el 50**. Pasado ese punto la XP sigue acumulándose, pero el nivel no sube.
- Solo los **usuarios registrados** ganan XP. Los invitados no reciben nada: en su pantalla de fin de partida se les invita a crear una cuenta para ganar XP.
- La XP se concede **exclusivamente al terminar una partida con resultado** (no en partidas canceladas).
- Con [bots en la mesa](#experiencia-con-bots) se gana menos: cuantas más personas, más experiencia.

```mermaid
flowchart LR
    G["Partida termina<br/>con ganador"] --> P["ExperienceService.<br/>processPlayer"]
    P --> DB[("users.total_xp<br/>+= XP ganada")]
    P --> EV["GameFinalized<br/>(canal privado users.id)"]
    EV --> UI["Pantalla de fin de partida:<br/>desglose y barra de nivel"]
    DB --> LVL["levelFromXp(total_xp)<br/>nivel calculado al leer"]
    LVL --> VIEW["Perfil, amigos,<br/>clasificación, salas"]
```

---

## 2. Cómo se gana experiencia

La XP de una partida se compone de **tres conceptos** (constantes de `ExperienceService`):

| Concepto | Constante | XP | Condición |
| --- | --- | :-: | --- |
| **Victoria** | `XP_WIN` | **100** | El jugador está en el bando ganador. |
| **Derrota** | `XP_LOSS` | **30** | El jugador está en el bando perdedor (aunque haya sido eliminado). |
| **Eliminación** | `XP_ELIMINATION` | **+20** por cada una | Por cada jugador que eliminó. |
| **MVP** | `XP_MVP` | **+15** | Ser el jugador que **más daño causó** en la partida. |

```text
XP total = (100 si gana, 30 si pierde) + 20 × eliminaciones + (15 si es MVP)
```

**Ejemplos**

| Situación | Cálculo | XP |
| --- | --- | :-: |
| Gana sin eliminar a nadie ni ser MVP | 100 | 100 |
| Pierde sin hacer nada destacable | 30 | 30 |
| Gana con 2 eliminaciones | 100 + 40 | 140 |
| Gana, 1 eliminación y MVP | 100 + 20 + 15 | 135 |
| Pierde pero es MVP con 1 eliminación | 30 + 20 + 15 | 65 |

### Experiencia con bots

Lo que cuenta es **cuántas personas** hay en la mesa, no cuántos bots (`SHARE_BY_PEOPLE`):

| Personas | Porcentaje | Victoria | Derrota | Eliminación | MVP |
| :-: | :-: | :-: | :-: | :-: | :-: |
| 1 | 30 % | 30 | 9 | +6 | +5 |
| 2 | 65 % | 65 | 20 | +13 | +10 |
| 3 o más | 100 % | 100 | 30 | +20 | +15 |

- Cada concepto se redondea por separado, para que el desglose sume lo que dice el total.
- Los **invitados cuentan como personas**, aunque ellos no guarden experiencia.
- Quien se va a mitad de partida sigue contando: el porcentaje es el de la mesa que empezó.
- La sala de espera avisa del porcentaje (`xp_share`) y el recibo del final lo recuerda si no es el 100 %.
- No hay límite diario.

### Monedas

Cada partida paga también monedas (`users.coins`), con las reglas de [`CoinService`](../backend/app/Services/Game/Engine/CoinService.php). No se pueden comprar con dinero.

| Concepto | Monedas |
| --- | :-: |
| Terminar la partida | 40 |
| Ganarla | +40 |
| Cada **rival** eliminado (los del propio bando no se pagan) | +10 |
| MVP | +10 |
| Primera partida, una sola vez | 100 |
| Cada logro nuevo, una sola vez | 40 |
| Cada rango nuevo, una sola vez | 150 |

- A lo que paga la partida se le aplica el mismo porcentaje por personas que a la experiencia. A los pagos únicos, no.
- **Media jornada:** si la partida dura menos de 5 minutos, paga la mitad.
- Los pagos únicos se apuntan en `coin_payments`, así que no se cobran dos veces aunque se reinicie la experiencia. Lo conseguido antes de que hubiera monedas figura ahí con cero.
- El resumen llega en `coin_summary`, junto a `xp_summary`.

**Quién es el MVP.** `resolveMvp` recorre a los jugadores y elige al de mayor `damage_dealt`; en caso de **empate** gana quien tenga más eliminaciones y, si siguen iguales, quien haya recibido menos daño. Si **nadie causó daño** (todos con 0), **no hay MVP**.

**Quién *no* recibe XP**

- Los **bots**.
- Los **invitados** (el resumen se calcula internamente pero no se guarda ni se les envía).
- Los jugadores que **abandonaron vivos** antes del final: se les omite del recuento de la partida.
- Todos, si la partida se **cancela** o si no queda nadie conectado al terminar (con bots en la mesa, se guarda igual).

---

## 3. La curva de niveles

El coste de cada «escalón» crece con el nivel siguiendo una potencia:

```text
Coste de pasar del nivel N al N+1  =  round( 50 × N^1.5 )
```

con `LEVEL_BASE = 50`, `LEVEL_EXPONENT = 1.5` y `MAX_LEVEL = 50`.

El nivel de un usuario es el mayor `N` tal que la suma de los costes de los niveles anteriores no supera su XP total:

```text
nivel = 1
mientras nivel < 50 y (acumulado + coste(nivel)) <= total_xp:
    acumulado += coste(nivel)
    nivel += 1
```

### Tabla de referencia

| Nivel | XP del escalón anterior | XP total para alcanzarlo | Partidas aprox. ganando (100 XP) | Partidas aprox. ganando (135 XP) |
| :-: | :-: | :-: | :-: | :-: |
| 2 | 50 | 50 | 1 | 1 |
| 3 | 141 | 191 | 2 | 2 |
| 4 | 260 | 451 | 5 | 4 |
| 5 | 400 | 851 | 9 | 7 |
| 10 | 1.350 | 5.552 | 56 | 42 |
| 15 | 2.619 | 15.998 | 160 | 119 |
| 20 | 4.141 | 33.567 | 336 | 249 |
| 25 | 5.879 | 59.404 | 595 | 441 |
| 30 | 7.808 | 94.514 | 946 | 701 |
| 40 | 12.178 | 196.099 | 1.961 | 1.453 |
| **50** | 17.150 | **344.756** | 3.448 | 2.554 |

Los primeros niveles llegan rápido (el nivel 5 en unas 7–9 victorias) y los últimos exigen una dedicación enorme. El nivel 50 es, en la práctica, un objetivo a muy largo plazo.

### Progreso dentro del nivel

Para las barras de progreso, la API de niveles (`totalXpForLevel`) permite saber cuánta XP acumulada corresponde al inicio de cada nivel:

```text
XP en el nivel actual = total_xp − totalXpForLevel(nivel)
XP que cuesta el nivel = totalXpForLevel(nivel + 1) − totalXpForLevel(nivel)
porcentaje = XP en el nivel actual / XP que cuesta el nivel
```

En el nivel máximo (50), el frontend muestra la barra completa y el texto de nivel máximo.

### Rangos

El frontend asigna una etiqueta de **rango** según el nivel (en `getRankLabel`):

| Nivel | Rango |
| --- | --- |
| 1 – 5 | Principiante |
| 6 – 10 | Eventual |
| 11 – 15 | Eficiente |
| 16 – 20 | Competente |
| 21 – 25 | Solvente |
| 26 – 30 | Influyente |
| 31 – 35 | Imponente |
| 36 – 40 | Imprescindible |
| 41 – 45 | Intocable |
| 46 – 50 | Prejubilable |

En el perfil, la placa del nivel cambia de material cada 10 niveles: cartón, plástico, madera, acero y mármol.

### Marcos por nivel

Cada rango nuevo abre un marco para la foto, y el nivel 50, el último. La polaroid es la única que se tiene desde el principio. La lista que manda es `BY_LEVEL`, en [`CharacterLook`](../backend/app/Support/CharacterLook.php); `LEVELS`, en [`pieces.ts`](../frontend/src/components/character/pieces.ts), la repite para dibujar los candados. En el editor llevan fondo verde azulado (los de logro, morado) y no cuentan para `ach_three_pieces`.

| Nivel | Rango | Marco |
| --- | --- | --- |
| 6 | Eventual | Frágil |
| 11 | Eficiente | Clip gigante |
| 16 | Competente | Material prestado |
| 21 | Solvente | Fajo de billetes |
| 26 | Influyente | Aro de luz |
| 31 | Imponente | Sede central |
| 36 | Imprescindible | No desenchufar |
| 41 | Intocable | Caja fuerte |
| 46 | Prejubilable | Paracaídas de oro |
| 50 | Prejubilable | Óleo del fundador |

Los dibujos están en [`frames.ts`](../frontend/src/components/character/frames.ts), en dos versiones: entera, y simplificada para las listas. [`Photo`](../frontend/src/components/character/Photo.tsx) los pone en el perfil, la clasificación, los amigos, las invitaciones, el buzón, la ficha del rival, el resultado y la nómina.

### Piezas de monedas

Se compran con [monedas](#monedas) y se quedan para siempre. La lista y los precios son `COINS`, en [`CharacterLook`](../backend/app/Support/CharacterLook.php); la de `pieces.ts` las repite para dibujarlas. El servidor las vende con `POST /me/purchases` ([`ShopService`](../backend/app/Services/ShopService.php)) y la tienda es [`ShopWindow`](../frontend/src/components/shop/ShopWindow.tsx), que se abre desde el perfil y desde el editor del personaje. Los invitados no compran.

La máquina entrega de tres maneras ([`vending.ts`](../frontend/src/components/shop/vending.ts)): lo normal es que la prenda caiga; una de cada doce compras se atasca y hay que golpear la máquina, y las piezas de 1.200 y la que completa la tienda se celebran con luces, confeti y música. Comprarlo todo da el logro `ach_whole_shop` y el traje de billetes.

| Precio | Cuáles |
| :-: | --- |
| 150 | Polo de la empresa, Camisa remangada, Ojos de pósit, Rodajas de pepino |
| 400 | Chaleco de rombos, Chaleco acolchado, Americana y cuello alto, Playa de videollamada, Cubículo con gatito |
| 700 | Traje cruzado, Esmoquin, Realidad virtual, Croma sin acabar, Cuarto de servidores |
| 1.200 | Abrigo de pieles, Batín y zapatillas |

---

## 4. Qué ocurre al terminar una partida

Dentro de `GameFinalizationService::finalize`, para cada jugador que no abandonó:

```mermaid
sequenceDiagram
    participant F as GameFinalizationService
    participant X as ExperienceService
    participant DB as MySQL
    participant WS as Reverb
    participant C as Cliente del jugador

    F->>X: resolveMvp(playersData)
    loop cada jugador
        F->>X: processPlayer(player, mvpId, share)
        X->>X: calcula base, eliminaciones y MVP
        alt usuario registrado
            X->>DB: UPDATE users SET total_xp = total_xp + XP
            X->>DB: lee el nuevo total_xp
        end
        X-->>F: resumen de XP
        F->>WS: GameFinalized (solo registrados), canal privado users.{id}
    end
    WS-->>C: xp_summary
    C->>C: muestra el desglose y la barra de nivel
```

Detalles importantes:

- La suma se hace con **`increment`** directamente en SQL, no leyendo y reescribiendo, para evitar condiciones de carrera si el mismo usuario terminara dos partidas a la vez.
- El nivel **tras** ganar la XP se calcula sobre el nuevo `total_xp`.
- El evento `GameFinalized` se emite **solo a usuarios registrados**, por su canal privado `users.{id}` (solo él puede escucharlo). Los invitados no tienen canal privado.

### Forma del resumen (`xp_summary`)

```json
{
  "breakdown": {
    "base": 100,
    "eliminations": { "count": 1, "xp": 20 },
    "mvp": 15
  },
  "total_earned": 135,
  "share": 100,
  "account": {
    "total_xp": 5600,
    "level": 10,
    "xp_current": 48,
    "xp_needed": 1581
  }
}
```

| Campo | Significado |
| --- | --- |
| `breakdown.base` | XP por victoria (100) o derrota (30). |
| `breakdown.eliminations` | Nº de eliminaciones y la XP que aportan. |
| `breakdown.mvp` | 15 si fue MVP; 0 si no. |
| `total_earned` | Suma de todo lo anterior. |
| `share` | Porcentaje aplicado según las personas de la mesa. Los importes ya lo llevan descontado. |
| `account` | Estado de la cuenta **después** de sumar. Es `null` para invitados. |
| `account.xp_current` | XP acumulada dentro del nivel actual. |
| `account.xp_needed` | Coste total del nivel actual (para dibujar la barra). |

---

<p align="center">
  <img src="assets/game-over.png" alt="Desglose de experiencia al terminar la partida" width="820">
</p>

## 5. Dónde se muestra el nivel

| Lugar | Cómo se obtiene el nivel |
| --- | --- |
| **Perfil** (propio y público): «Nivel N — Rango» y barra de progreso | Frontend: `getLevelProgress(totalXp)` en `ProfileHeader`. |
| **Lista de amigos** | Frontend: `levelFromXp(friend.totalXp)`. La API de amigos devuelve `totalXp`. |
| **Clasificación (top 10)** | Backend: `LeaderBoardResource` devuelve `total_xp` y `level` (calculado con `ExperienceService::levelFromXp`). Se ordena por `total_xp` descendente e ignora a los invitados. |
| **Sala de espera** (nivel de cada jugador) | Backend: `RoomService::getRoom` calcula el nivel de cada usuario registrado (los invitados, nivel 1). |
| **Fin de partida**: desglose de XP y barra | Backend: viene en `xp_summary.account` por el evento `GameFinalized`. |
| **Sala de control** | El modal de edición de usuario permite **reiniciar la XP a 0** (`resetXp`). |

Cualquier dato de nivel que llegue del servidor está calculado con la misma fórmula que el frontend, porque **la fórmula está duplicada** (ver siguiente apartado).

---

## 6. La API de `ExperienceService`

[`ExperienceService`](../backend/app/Services/Game/Engine/ExperienceService.php) agrupa la lógica. Los métodos de niveles son **estáticos** para poder usarlos desde cualquier parte (recursos, otros servicios).

| Método | Descripción |
| --- | --- |
| `static xpRequiredForLevel(int $level): int` | Coste del escalón del nivel `N` al `N+1`: `round(50 × N^1.5)`. |
| `static levelFromXp(int $totalXp): int` | Nivel correspondiente a una XP total (máximo 50). |
| `static totalXpForLevel(int $level): int` | XP total acumulada necesaria para **estar** en ese nivel. |
| `resolveMvp(array $playersData): ?string` | ID del jugador con más daño causado, o `null`. |
| `static shareFor(int $people): int` | Porcentaje de experiencia con esas personas en la mesa. |
| `processPlayer(array $player, ?string $mvpPlayerId, int $share = 100): array` | Calcula la XP de un jugador, la guarda si no es invitado y devuelve el resumen. |

Uso típico:

```php
use App\Services\Game\Engine\ExperienceService;

$level = ExperienceService::levelFromXp($user->total_xp);
```

El frontend tiene una **copia en TypeScript** de la fórmula en [`utils/experience.ts`](../frontend/src/utils/experience.ts) (con el comentario «Mismas constantes que `ExperienceService.php`»), que se usa para el perfil y la lista de amigos sin pedir el nivel al servidor.

---

## 7. Guía: modificar el sistema

### 7.1 Cambiar cuánta XP se concede

Edita las constantes de [`ExperienceService`](../backend/app/Services/Game/Engine/ExperienceService.php) (`XP_WIN`, `XP_LOSS`, `XP_ELIMINATION`, `XP_MVP`). Solo afecta a las partidas **futuras**; el XP ya concedido no se recalcula. No hace falta tocar el frontend: el desglose viene del servidor.

El reparto con bots está en `SHARE_BY_PEOPLE`. Si cambias el de una sola persona, cambia también `SOLO_XP_SHARE` en [`utils/experience.ts`](../frontend/src/utils/experience.ts), que es el que anuncia la ventana «Jugar contra bots».

### 7.2 Cambiar la curva o el nivel máximo

Hay que cambiar **las dos copias a la vez**; si no, habrá discrepancias entre el nivel que calcula el servidor y el que calcula el cliente.

| Qué | Backend | Frontend |
| --- | --- | --- |
| Constantes `LEVEL_BASE`, `LEVEL_EXPONENT`, `MAX_LEVEL` | `ExperienceService.php` | `utils/experience.ts` |
| Fórmula del escalón | `xpRequiredForLevel` | `xpRequiredForLevel` |

Consecuencias:

- **El nivel de todos los usuarios cambia al instante** (se recalcula siempre desde `total_xp`). Una curva más exigente bajará los niveles actuales; una más suave los subirá.
- Si cambias `MAX_LEVEL`, revisa los **rangos** (`getRankLabel`) y los textos de nivel máximo.
- Los bucles de `levelFromXp` y `totalXpForLevel` son lineales en el número de niveles: irrelevante con 50, pero ten en cuenta que se ejecutan por cada fila en la clasificación.

### 7.3 Añadir una nueva fuente de XP

Por ejemplo, «+10 XP por curar 5 puntos o más». Pasos:

1. **Constante** nueva en `ExperienceService` (p. ej. `XP_HEALER = 10`).
2. En **`processPlayer`**, calcula el concepto con los datos del jugador (`$player['healing_done']`, …) y súmalo a `$xpTotal`. Si necesitas un dato que no existe en `$playersData`, añádelo como se explica en [`achievements.md`](achievements.es.md#82-que-necesita-un-dato-nuevo).
3. **Añádelo al resumen** en `buildSummary` (`breakdown`) para que llegue al cliente.
4. **Frontend:** amplía `XpBreakdown` en `types/xp.ts` y muéstralo como una línea más de la lista en [`Payslip.tsx`](../frontend/src/components/game/overlays/game-over/Payslip.tsx).

### 7.4 Cambiar los rangos

Los tramos se definen en `getRankLabel` ([`utils/experience.ts`](../frontend/src/utils/experience.ts)), que usan el perfil y el final de partida. Los nombres están en `frontend/src/locales/es/common.json` (`experience`).

### 7.5 Reiniciar o ajustar la XP de un usuario

Desde la sala de control (editar datos del usuario → reiniciar XP), que llama a `PUT /users/{user}` con `resetXp`. No hay una interfaz para fijar un valor arbitrario.

### 7.6 Probar

Para comprobar niveles sin jugar cientos de partidas:

```bash
php artisan tinker
>>> use App\Services\Game\Engine\ExperienceService;
>>> ExperienceService::levelFromXp(5552);        // 10
>>> ExperienceService::totalXpForLevel(50);      // 344756
>>> App\Models\User::find(1)->update(['total_xp' => 5552]);
```

Y, para ver el desglose real, juega una partida en una **sala de depuración** y fuerza una victoria (`room_actions.force_win`): se ejecuta la finalización completa con el reparto de XP.

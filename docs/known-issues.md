[⬅️ Volver al README](../README.es.md)

# Posibles bugs detectados

Lista de comportamientos del código que **parecen incorrectos** y conviene revisar. Se detectaron leyendo el código al redactar la documentación; **ninguno está verificado ejecutando el proyecto**, así que cada punto indica cómo comprobarlo.

**Severidad:** 🔴 alta (rompe una funcionalidad) · 🟠 media (comportamiento incorrecto) · 🟡 baja (cosmético o de bajo impacto).

| # | Sev. | Resumen | Área |
| :-: | :-: | --- | --- |
| 2 | 🟠 | Las cartas caóticas nunca entran al mazo | Cartas |
| 4 | 🟠 | El Jefe no gana si el Secretario sigue vivo | Partida |
| 5 | 🟡 | `return_to` del login social sin validar (open redirect) | Seguridad |
| 6 | 🟡 | `cards_played` se cuenta de más | Estadísticas |
| 7 | 🟡 | `has_potato_launcher` inconsistente entre cliente y servidor | Cartas |
| 8 | 🟡 | La Evasión se puede jugar por `/action` y se consume sin efecto | Cartas |
| 9 | 🟡 | Etiquetas de rango distintas en perfil y fin de partida | UI |
| 10 | 🟡 | 4 logros registrados sin lógica | Logros |

---

## Índice

- [Resumen](#posibles-bugs-detectados)
- [2. Cartas caóticas](#2-las-cartas-caóticas-nunca-entran-al-mazo-)
- [4. Victoria del Jefe](#4-el-jefe-no-gana-si-el-secretario-sigue-vivo-)
- [5. `return_to` sin validar](#5-return_to-del-login-social-sin-validar-)
- [6. `cards_played`](#6-cards_played-se-cuenta-de-más-)
- [7. `has_potato_launcher`](#7-has_potato_launcher-inconsistente-)
- [8. Evasión por `/action`](#8-la-evasión-se-puede-jugar-por-action-)
- [9. Etiquetas de rango](#9-etiquetas-de-rango-distintas-)
- [10. Logros sin lógica](#10-logros-registrados-sin-lógica-)
- [Otros puntos menores](#otros-puntos-menores-detectados)

---

## 2. Las cartas caóticas nunca entran al mazo 🟠

- **Dónde:** `backend/app/Services/Game/Engine/DeckService.php`, `maybeInjectChaoticCard`.
- **Problema:** lee `config('game.game.cards.cards')`, una ruta que no existe. La correcta es `game.cards.cards` (el archivo es `config/game/cards.php`). La lista de cartas caóticas queda vacía y no se inyecta ninguna.
- **Cómo verificar:** `php artisan tinker` → `config('game.game.cards.cards')` devuelve `null`; `config('game.cards.cards')` devuelve el catálogo.
- **Solución sugerida:** cambiar la ruta a `config('game.cards.cards', [])`. Después, probar el equilibrio (15 % por mazo construido).

## 4. El Jefe no gana si el Secretario sigue vivo 🟠

- **Dónde:** `backend/app/Services/Game/Status/GameFinalizationService.php`, `checkAndFinalizeVictory`.
- **Problema:** la victoria del Jefe exige `boss && !secretary && !intern && !union`. Con Jefe y Secretario vivos y el resto eliminados no se declara victoria, aunque las reglas dicen que el Secretario gana con el Jefe. La rama de abandono (`checkDisconnectionVictory`) sí contempla `hasBoss || hasSecretary`.
- **Cómo verificar:** en sala de depuración (4 jugadores), matar a Sindicalista y Becaria con `set_is_dead` y comprobar que la partida no termina.
- **Solución sugerida:** que gane el bando del Jefe cuando no queden Sindicalistas ni Becaria vivos, sin exigir que el Secretario haya muerto.

## 5. `return_to` del login social sin validar 🟡

- **Dónde:** `backend/app/Http/Controllers/Auth/SocialAuthController.php` (`redirect` y `callback`).
- **Problema:** el valor se guarda tal cual en sesión y se concatena a `FRONTEND_URL` (`{FRONTEND_URL}{return_to}?login=success`). Un valor que no empiece por `/` (p. ej. `@sitio.com` o `.sitio.com`) podría llevar a otro dominio tras el login (open redirect).
- **Cómo verificar:** `/auth/google/redirect?return_to=@example.com` y completar el login.
- **Solución sugerida:** aceptar solo valores que empiecen por `/` y no por `//` ni contengan `\`; si no, usar `/`.

## 6. `cards_played` se cuenta de más 🟡

- **Dónde:** `PlayerHandService::findAndRemoveCard` y `GameActionService::playAction`.
- **Problema:** `findAndRemoveCard` hace `hincrby cards_played` y `playAction` lo vuelve a hacer: cada carta jugada suma 2. Además, esquivar, descartar por sabotaje o sacrificar también suma 1 sin ser «jugar».
- **Cómo verificar:** jugar una carta y leer `room:{id}:player:{pid}:stats` → `cards_played`.
- **Solución sugerida:** retirar el incremento de `findAndRemoveCard` (o del `playAction`) y decidir explícitamente qué acciones cuentan.

## 7. `has_potato_launcher` inconsistente 🟡

- **Dónde:** `CardValidationService::checkPerkLimit` (backend), `useCardPlayability.ts` y `data/game/perks.ts` (frontend).
- **Problema:** el servidor no cuenta `has_potato_launcher` en el límite de 3 pasivas, pero el cliente sí. Además, en `perks.ts` la entrada apunta a `cardType: 14` (Suerte) en vez de `16`, por lo que muestra la información de otra carta. `usePlayerActions.hasEquippedPerks` tampoco la contempla, así que quien solo la lleva no puede abrir el modo descarte.
- **Cómo verificar:** equipar Lanzapatatas más 3 pasivas normales; abrir su info desde la ranura.
- **Solución sugerida:** unificar el criterio (¿ocupa hueco o no?) en ambos lados y corregir `cardType` a 16.

## 8. La Evasión se puede jugar por `/action` 🟡

- **Dónde:** `GameActionService::playAction`.
- **Problema:** los `match` no tienen rama para el `card_id` 3, así que `default => null` no valida ni aplica nada, pero la carta se retira de la mano. Solo el frontend impide jugarla fuera de una reacción. Lo mismo ocurre con cualquier `card_id` sin rama.
- **Cómo verificar:** `POST /rooms/{id}/action` con una Evasión en mano.
- **Solución sugerida:** rama de validación que lance `INVALID_ACTION` para el id 3, y un `default` que lance excepción en lugar de ignorar.

## 9. Etiquetas de rango distintas 🟡

- **Dónde:** `frontend/src/utils/experience.ts` (`getRankLabel`) y `components/game/overlays/game-over/XPSummaryCard.tsx`.
- **Problema:** mismos umbrales (10 y 25), pero nombres distintos: *Principiante / Veterano / Prejubilado* frente a *Becario / Empleado del Mes / CEO Legendario*.
- **Solución sugerida:** que `XPSummaryCard` use `getRankLabel`.

## 10. Logros registrados sin lógica 🟡

- **Dónde:** `AchievementSeeder.php`, `AchievementService.php` y `frontend/src/data/app/achievements.ts`.
- **Problema:** `ach_triple_kill`, `ach_failed_mass_attack`, `ach_play_10` y `ach_play_25` existen en la base de datos y en el frontend (`active: false`), pero ninguna condición los concede.
- **Solución sugerida:** implementarlos con las recetas de [`achievements.md`](achievements.es.md#8-recetas-según-el-tipo-de-logro) o retirarlos hasta que se hagan.

---

## Otros puntos menores detectados

| Dónde | Observación |
| --- | --- |
| `ReconnectionService::handleReconnection` | Compara `acting_boss_grace_period` con el ID del jugador, pero esa clave guarda un token (`grace_acting_…`). La rama «el jefe interino vuelve a tiempo» nunca se cumple. |
| `LiveGameService::startGame`, `LiveRoomService::kickPlayer` | No comprueban que la sala siga en `waiting`. |
| `StoreRoomRequest::messages` | Los mensajes de `turn_timeout` dicen 30–90 s; la regla real es 60–120 s. |
| `GameFinalizationService::finalize` | Los logros se evalúan antes de guardar la partida (`createGame`); afecta a logros basados en historial. |
| `ExperienceService` / `experience.ts` | La fórmula de niveles está duplicada sin comprobación automática de que coincidan. |
| `friendships`: envío y aceptación | El servidor no comprueba `is_guest`; la restricción de invitados es solo de interfaz. |
| `FriendshipService::sendRequest` | La dirección contraria se comprueba sin transacción ni bloqueo: dos solicitudes cruzadas simultáneas podrían crear dos filas. |
| `FriendshipService::getFriends` | Llama a `$user->friends()`, que no existe. No se usa en ningún sitio. |
| Registro con correo y contraseña | No verifica el correo: alguien puede registrarse con uno ajeno e impedir que su dueño entre con Google o Discord. |
| `SocialAuthController::callback` | Con una sesión activa (incluida la de invitado) siempre vincula en lugar de iniciar sesión. |
| `DELETE /users/{user}/social/{provider}` | No valida el proveedor: con un texto cualquiera responde éxito sin borrar nada. |
| `ExperienceService::resolveMvp` | En caso de empate de daño gana el primero de la lista, sin criterio definido. |
| `AchievementService::evaluateEndGameAchievements` | La numeración de los comentarios salta del 7 al 9. |
| `frontend/public/achievements/` | Los archivos `*_big.png` y `*_sketch.*` no se referencian. |
| `frontend/src/components/admin/RoomsTab.tsx` | Compara el estado de la sala con `"playing"`, pero el valor real es `"in_game"`: el panel no distingue las salas en partida. `tsc --noEmit` lo marca (4 errores). |

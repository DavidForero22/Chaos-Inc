🌐 **English** · [Español](achievements.es.md)

[⬅️ Back to the README](../README.md)

# Achievements: how they work and how to create one

This document explains the Chaos Resources achievement system — where each achievement is defined, when it is evaluated and how the player is notified — and includes a step-by-step guide to **create new ones**.

**Reference source code**

| Piece | File |
| --- | --- |
| Unlock logic | [`AchievementService`](../backend/app/Services/Game/Engine/AchievementService.php) |
| Database registration | [`AchievementSeeder`](../backend/database/seeders/AchievementSeeder.php), [`Achievement`](../backend/app/Models/Achievement.php) |
| Call site (match end) | [`GameFinalizationService::finalize`](../backend/app/Services/Game/Status/GameFinalizationService.php) |
| Call site (mid-match) | [`TurnService::advanceTurn`](../backend/app/Services/Game/Engine/TurnService.php) |
| Presentation data | [`frontend/src/data/app/achievements.ts`](../frontend/src/data/app/achievements.ts) |
| Images | [`frontend/public/achievements/`](../frontend/public/achievements/) |

---

## Table of contents

1. [Overview](#1-overview)
2. [Current catalogue](#2-current-catalogue)
3. [When and how they are evaluated](#3-when-and-how-they-are-evaluated)
4. [Persistence](#4-persistence)
5. [Notifying the player](#5-notifying-the-player)
6. [Where achievements are shown](#6-where-achievements-are-shown)
7. [Guide: creating a new achievement](#7-guide-creating-a-new-achievement)
8. [Recipes by achievement type](#8-recipes-by-achievement-type)
9. [Final checklist](#9-final-checklist)
10. [Common mistakes](#10-common-mistakes)

---

## 1. Overview

<p align="center">
  <img src="assets/achievements.png" alt="Achievements in the profile" width="820">
</p>

An achievement has **three pieces living in different places**, joined by a **text identifier** (`ach_…`):

```mermaid
flowchart LR
    ID["Achievement ID<br/>ach_win_boss"] --- DB["Database<br/>achievements table<br/>(ID only)"]
    ID --- LOGIC["Unlock logic<br/>AchievementService.php<br/>(the condition)"]
    ID --- FRONT["Presentation<br/>achievements.ts<br/>(title, text, image)"]
```

The backend **does not know the texts or images**; the frontend **does not know the conditions**.

**General rules**

- Only **registered users** unlock achievements.
- Each one is unlocked **once** per user.
- **End-of-match** achievements are only evaluated for **winners** (inside `if ($player['has_won'])`), unless placed outside that block.
- Match achievements are **not retroactive**. The [progress](#achievements-outside-a-match) ones are: anyone who already qualifies receives them on their next visit.
- **Cancelled** matches evaluate nothing.
- **They can be earned with bots too**, even playing alone. *¿Tú También, Bruto?* still needs a real friend.
- Some are earned [outside a match](#achievements-outside-a-match).

---

## 2. Current catalogue

46 achievements, **all active**. The 36 most recently published ones use a [placeholder icon](#placeholder-icons).

| ID | Title (Spanish) | Condition | Evaluated |
| --- | --- | --- | --- |
| `ach_win_intern` | El Lobo de Chaos Resources | Win as Intern (without being promoted to Boss). | Match end |
| `ach_win_secretary` | Lamebotas Profesional | Win as Secretary (without being promoted). | Match end |
| `ach_win_boss` | Jefazo del Año | Win as the original Boss. | Match end |
| `ach_win_unionist` | Abajo con el Trabajo | Win as Unionist. | Match end |
| `ach_last_unionist` | Solo ante el Peligro | Win as the only living Unionist in a 6-player match. | Match end |
| `ach_inherited_boss` | Heredero del Poder | Win after being promoted to acting boss. | Match end |
| `ach_no_passives` | Sin Bolsillos | Win without equipping any passive. | Match end |
| `ach_no_defense` | Pecho de Hierro | Win without dodging or shielding any attack. | Match end |
| `ach_one_hp` | Invencible | Win with 1 health left. | Match end |
| `ach_luck` | Suerte del Principiante | Draw an extra card with *Luck* 3 turns in a row. | **Mid-match** |
| `ach_triple_kill` | BIG SHOT | Eliminate 3 players in one match (win or lose). | End of match |
| `ach_failed_mass_attack` | Desgraciado Mal-pagado | An Inspección that all 5 opponents at a table of 6 dodge or block. | End of match |
| `ach_play_10` | Empleado en Prácticas | Play 10 matches (cancelled ones do not count). | End of match |
| `ach_play_25` | Empleado Indefinido | Play 25 matches (cancelled ones do not count). | End of match |
| `ach_play_42` | La Respuesta | Play 42 matches (cancelled ones do not count). | Match end |
| `ach_win_streak` | Tres en Raya | Win 3 matches in a row. Cancelled or abandoned matches neither count nor break the streak. | Match end |
| `ach_comeback` | Un Asalto Más | Win a match after losing 3 in a row. | Match end |

### Feat achievements

All are evaluated at match end. “Win” here means **winning in combat**: a win because the opponents left does not grant them.

| ID | Title | Condition | Based on |
| --- | --- | --- | --- |
| `ach_open_bar` | Barra Libre | Heal 4 or more injured players with a single Cañas. | `open_bar` mark |
| `ach_ghost_hours` | Despido Improcedente | Win while eliminated, having eliminated someone before. | `is_dead`, `eliminations` |
| `ach_grudge` | Rencor Laboral | Eliminate the first player who stressed you (win or lose). | `grudge_settled` mark |
| `ach_bodyguard` | Lamebotas con Dientes | Remove 15 stress points from Bosses in total, as Secretary. | `game_user.boss_healing_done` + this match |
| `ach_empty_desk` | Política de Mesas Limpias | In a single turn, leave 2 players with no cards using Robo, Monos Locos or Sabotaje. | `empty_desk` mark |
| `ach_no_confidence` | Moción de Censura | Deal the final blow to the Boss as Unionist. | `killed_boss` mark, `role` |
| `ach_collective_agreement` | Rebelión en la empresa | Win as Unionist at a table of 6 with all three alive and connected. | `role`, `is_dead`, `is_online` |
| `ach_bathroom_layoff` | Finiquito en el Retrete | Eliminate someone who lost their turn to your Laxante, before they play again. | `bathroom_layoff` mark |
| `ach_burnout_back` | Alta Voluntaria | Drop to 1 life point and win finishing with 3 or more. | `critical_reached` mark, `remaining_hp` |
| `ach_clean_hands` | Una de los Nuestros | Win as Intern eliminating the Boss and nobody else. | `killed_boss` mark, `eliminations` |
| `ach_fired_by_boss` | Así Me lo Pagas | Be eliminated by the Boss (or the acting boss) as Secretary (win or lose). | `fired_by_boss` mark |
| `ach_sold_world` | El Hombre que Vendió al Mundo | Win as the original Boss having eliminated your own Secretary. | `sold_secretary` mark |
| `ach_middle_manager` | Consecuencias imprevistas | Win without causing stress, with 4 or more Robo, Laxante, Sabotaje or Recorte cards. | `damage_dealt`, `card_details` |
| `ach_friend_fire` | ¿Tú También, Bruto? | Eliminate someone who is on your friends list when the match ends (win or lose). | `killed:{id}` marks, `friendships` |
| `ach_untouchable` | Los Intocables de Recursos Humanos | Win without taking a single point of stress. | `damage_received` |
| `ach_group_raid` | Dos Expedientes, un Sello | Eliminate 2 players with a single Inspección. | `group_raid` mark |
| `ach_cake_lie` | ¡El pastel es una mentira! | Play Cañas and then Inspección in the same turn (win or lose). | `cake_lie` mark |

### Achievements outside a match

| ID | Title | Condition | Evaluated |
| --- | --- | --- | --- |
| `ach_company_birthday` | Aniversario de la Empresa | Connect on 19 February (Madrid time), the day of the project's first commit in 2026. | On login and on page load (`GET /me`) |
| `ach_library_rat` | Ratón de Biblioteca | Discover all 17 cards: having held each one in hand at some point, across finished matches (`user_discovered_cards`). Playing them is not required. | Progress |
| `ach_level_7` | Licencia para Despedir | Reach level 7 (2,145 experience points). | Progress |
| `ach_five_friends` | Hola, Don José | Have 5 friends. | Progress |
| `ach_three_pieces` | El Diablo Viste de Oficina | Save a character wearing 3 unlockable pieces. | Progress |
| `ach_whole_shop` | ¡Calla y Coge mi Dinero! | Buy everything the [shop](levels.md#coin-pieces) sells. If pieces are added later, players who already had it keep it. | Progress |
| `ach_secret_room` | Creado por… | Enter the secret room (`/archivo`), through the grey dot in the corner of the building in "Saber más". | On entering (`POST /me/secret-room`) |
| `ach_lunar_new_year` | En Números Rojos | Visit the site during Chinese New Year: 5 days before and after. | On login and on page load (`GET /me`) |
| `ach_st_patrick` | La Olla de Oro | Visit the site during St Patrick's, 8–17 March. | On login and on page load (`GET /me`) |
| `ach_easter` | Sigue al Conejo Blanco | Visit the site during Easter: 5 days before and after the Sunday. | On login and on page load (`GET /me`) |
| `ach_halloween` | Truco o Contrato | Visit the site during Halloween, 26 October – 4 November. | On login and on page load (`GET /me`) |
| `ach_christmas` | Qué Bello Es Currar | Visit the site during Christmas, 22–31 December. | On login and on page load (`GET /me`) |

**Progress** means `evaluateProgressAchievements`, which looks at what is already saved: on page load, when opening the gallery, saving the character, accepting a friend, buying from the shop and at match end.

The days of each festivity come from [`Festivity`](../backend/app/Support/Festivity.php), using the server date in Madrid time. They match the days the site is decorated ([`festivities.ts`](../frontend/src/utils/festivities.ts)): change both together. They come back every year and count towards platinum.

They live in `evaluateLoginAchievements`, `evaluateProgressAchievements` and `enterSecretRoom`, and reach the browser in the response's `newAchievements` field.

### Unlockable character pieces

| Piece | Unlocked by |
| --- | --- |
| Crown | Winning a match with any role (not an achievement) |
| Party hat | `ach_company_birthday` |
| Sheriff hat | `ach_last_unionist` |
| Big shot glasses | `ach_triple_kill` |
| Nerd glasses and double-chin head | `ach_library_rat` |
| Hawaiian shirt | `ach_open_bar` |
| Greedy expression | `ach_luck` |
| Wounded expression | `ach_one_hp` |
| Sad expression | `ach_fired_by_boss` |
| Traumatised expression | `ach_failed_mass_attack` |
| Dazed expression | `ach_no_defense` |
| Balaclava | `ach_clean_hands` |
| Cigar | `ach_win_boss` |
| Eyepatch | `ach_sold_world` |
| Sideburns | `ach_play_25` |
| Handlebar moustache | `ach_no_confidence` |
| Unibrow | `ach_grudge` |
| Lab coat | `ach_middle_manager` |
| Cleaning overalls | `ach_empty_desk` |
| Picket dungarees | `ach_win_unionist` |
| Tang jacket | `ach_lunar_new_year` |
| Leprechaun top hat | `ach_st_patrick` |
| Bunny ears | `ach_easter` |
| Spectre mask | `ach_halloween` |
| Christmas sweater | `ach_christmas` |
| Suit of banknotes | `ach_whole_shop` |
| Chad head | Platinum: every achievement in the `all` list of [`config/game/achievements.php`](../backend/config/game/achievements.php), except those in `pending`. If another achievement is published later, players already wearing it keep it |

Photo frames earned by levelling up are in [levels.md](levels.md#level-frames).

The source of truth is `LOCKED` in [`CharacterLook`](../backend/app/Support/CharacterLook.php): the server refuses to save a piece that has not been earned. `LOCKS` in [`pieces.ts`](../frontend/src/components/character/pieces.ts) repeats it to draw the padlocks. If an admin revokes an achievement, its piece goes back to the basic one.

The marks noted during a match are written by [`AchievementTracker`](../backend/app/Services/Game/Engine/AchievementTracker.php).

**Retired achievements:** `ach_dodge_master` (Eso No es de mi Departamento), `ach_advance_booking` (Reserva Anticipada), `ach_employee_manual` (Se Leyó el Manual), `ach_own_stapler` (Con tu Propia Grapadora) and `ach_boss_instinct` (A los Pelotas no se les Toca). They are no longer granted or shown, but their rows remain in the database of earlier installations, so players who had them keep their gallery extras. Do not reuse those IDs.

### Placeholder icons

Achievements without final art use a simple SVG with a dashed border in [`frontend/public/achievements/provisional/`](../frontend/public/achievements/provisional/). To replace one, save the drawing in `frontend/public/achievements/` and change its `image` in [`achievements.ts`](../frontend/src/data/app/achievements.ts).

### Keeping an achievement unpublished

Add its ID to the `pending` list in [`config/game/achievements.php`](../backend/config/game/achievements.php) and set `active: false` in the frontend. Its statistics are still recorded, but it is not granted.

---

## 3. When and how they are evaluated

```mermaid
flowchart TD
    subgraph FIN["Match end"]
        F1["GameFinalizationService.finalize"] --> F2["collects each player's data<br/>playersData"]
        F2 --> F3["AchievementService.<br/>evaluateEndGameAchievements"]
    end
    subgraph MID["Mid-match"]
        M1["TurnService.advanceTurn<br/>(Luck draw)"] --> M2["AchievementService.<br/>evaluateMidGameAchievements"]
    end
    F3 --> OUT["New achievements:<br/>playerId, achievementId"]
    M2 --> OUT
    OUT --> EV["RoomStateUpdated<br/>achievement_notifications"]
```

### 3.1 Match end: `evaluateEndGameAchievements`

Receives `$playersData` (one entry per player who did not leave) and the player count.

| Field | Meaning |
| --- | --- |
| `player_id`, `user_id` | Room player and user IDs. |
| `is_guest` | Guest (ignored). |
| `display_name` | Name. |
| `has_won` | Whether their side won (the acting boss counts as Boss). |
| `role` | Original role: `boss`, `secretary`, `intern`, `union`. |
| `acting_boss` | Ended as acting boss. |
| `is_dead` | Eliminated. |
| `remaining_hp` | Health left (`max stress − current stress`). |
| `damage_dealt`, `damage_received`, `healing_done` | Damage dealt, taken and healing. |
| `cards_played`, `passives_played` | Cards played and passives equipped. |
| `eliminations` | Players eliminated. |
| `dodged_attacks` | Attacks dodged with a card. |
| `dodged_or_defended` | `1` if they ever dodged or shielded. |
| `cards_stolen` | Cards stolen. |
| `card_details` | Times each card was played. |
| `is_online` | Connected when the match ended. |
| `by_abandonment` | The match was won because the opponents left. |
| `boss_healing_done` | Stress removed from Bosses while Secretary. Stored in `game_user`. |
| `feats` | Every stat of the match, including the marks left by `AchievementTracker`. |

The number of living Unionists (`$aliveUnionistsCount`) is computed once before the loop.

### 3.2 Mid-match: `evaluateMidGameAchievements`

For achievements earned **during** the match. Takes the user ID and a **context array**. Only the *Luck* streak uses it today:

```php
$newAchievements = app(AchievementService::class)
    ->evaluateMidGameAchievements((int) $userId, ['luck_streak' => $luckStreak]);
```

The caller is responsible for **notifying**.

---

## 4. Persistence

| Table | Contents |
| --- | --- |
| `achievements` | Catalogue: `id` (string, primary key) and timestamps. |
| `achievement_user` | Unlocked: `user_id`, `achievement_id`, `unlocked_at`. **Unique** per pair. |

`achievement_user.achievement_id` is a **foreign key**, so **the ID must exist in `achievements` first**.

At match end: the service finds which ones the user already has, keeps the **new** ones (`array_diff`), saves them with `syncWithoutDetaching` and adds `{ playerId, achievementId }` to the response.

---

## 5. Notifying the player

```mermaid
sequenceDiagram
    participant S as Server
    participant WS as Reverb
    participant C as Player's client
    participant O as Other clients

    S->>WS: RoomStateUpdated with achievement_notifications
    WS-->>C: event
    C->>C: "Achievement unlocked!" toast, kept for the end screen
    WS-->>O: event
    O->>O: log line: "X unlocked achievement Y"
```

```json
"achievement_notifications": [ { "playerId": "12", "achievementId": "ach_win_boss" } ]
```

[`useGameSockets`](../frontend/src/hooks/game/network/useGameSockets.ts) handles each item: for **your own**, a pop-up (~5 s) and a place on the **end screen**; for **others**, a notification and a log line. Title and image come from `ACHIEVEMENTS`; an unknown ID shows the ID and a placeholder.

---

## 6. Where achievements are shown

| Place | Behaviour |
| --- | --- |
| **Profile** | Sticker grid. Unlocked: image, date and description. Locked: greyed image, description and flavour text. `active: false` show as "Coming soon…". Completion percentage and frame (`HonorFrame`: no rank, copper, silver, gold and platinum, each more ornate) count **active** ones only (`getAchievementProgress`). With all of them unlocked, the platinum cup (`PlatinumTrophy`) appears next to the name. |
| **In-match** | Toast on unlock. |
| **End screen** | Achievements earned in that match. |
| **Gallery (extras)** | Unlocked by **accumulating achievements** (`config/gallery.php`: 3, 6, 9, 12, 18, 24 and 30, out of the 46 available). |
| **Admin** | The user edit modal can grant or remove them. `PUT /users/{user}` with `activeAchievements` **syncs** the list. |

> Adding new **active** achievements means 100% also requires them.

---

## 7. Guide: creating a new achievement

Example: unlock *BIG SHOT* (`ach_triple_kill`, "eliminate 3 players in one match").

### Step 1: pick the ID and register it

Lowercase with the `ach_` prefix. **Never change it once published.** Add it to the `all` list in [`config/game/achievements.php`](../backend/config/game/achievements.php), which `AchievementSeeder` saves and platinum requires:

```php
'all' => [
    // …
    'ach_one_hp',
    'ach_my_new_one',   // ← new
],
```

```bash
php artisan db:seed --class=AchievementSeeder
# With Docker
docker compose exec backend php artisan db:seed --class=AchievementSeeder
```

> Docker deployments run `migrate --force --seed` on every start.

### Step 2: write the condition

For *BIG SHOT*, after the `if ($player['has_won']) { … }` block and **before** the saving code, so it counts even when losing:

```php
if ((int) ($player['eliminations'] ?? 0) >= 3) {
    $achievementsToUnlock[] = 'ach_triple_kill';
}
```

> If it must count **only on a win**, put it **inside** the `has_won` block.

### Step 3: describe it in the frontend

In [`data/app/achievements.ts`](../frontend/src/data/app/achievements.ts):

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

The three texts are written in `frontend/src/locales/es/achievements.json` (and in every other language). `bun run check:texts` warns if one is missing.

| Field | Description |
| --- | --- |
| `id` | Same as the backend. |
| `title` | Visible name. |
| `technicalDescription` | What to do, as a clear instruction. |
| `lore` | Humorous flavour text. |
| `image` | Public path of the image. |
| `active` | `true` once the condition works. |

The array **order** is the sticker order.

### Step 4: add the image

Put it in [`frontend/public/achievements/`](../frontend/public/achievements/) (pattern `ach_N.webp`). Until then use `ach_placeholder.webp`.

### Step 5: test

1. **Debug room:** modify stress, kill players and **force a victory** (`room_actions.force_win`), which runs the full finalisation.
2. **Admin panel:** grant or remove it to see it in the profile.
3. Check `achievement_user` after the match.

You need a **registered user**, a match that **ends with a winner** and, for winner achievements, that user on the winning side.

---

## 8. Recipes by achievement type

### 8.1 Based on existing data

```php
// Healer: heal 5 or more stress in one match
if ((int) ($player['healing_done'] ?? 0) >= 5) {
    $achievementsToUnlock[] = 'ach_healer';
}

// Thief: steal 4 or more cards
if ((int) ($player['cards_stolen'] ?? 0) >= 4) {
    $achievementsToUnlock[] = 'ach_thief';
}
```

### 8.2 Needing new data

For something not measured yet (e.g. the failed mass attack):

1. **Initialise** the statistic in the player's `stats` hash ([`LiveGameService::assignRolesAndCards`](../backend/app/Services/Game/LiveGameService.php)).
2. **Increment it** where the event happens (`GameReactionService` / `ResolveMultiAttackJob`).
3. **Include it in `$playersData`** in [`GameFinalizationService::finalize`](../backend/app/Services/Game/Status/GameFinalizationService.php).
4. **Evaluate it** in `evaluateEndGameAchievements`.

### 8.3 Based on the user's history

```php
// Requires: use App\Models\GameUser;
$gamesPlayed = GameUser::where('user_id', $user->id)->count() + 1; // +1: current match not saved yet
if ($gamesPlayed >= 10) {
    $achievementsToUnlock[] = 'ach_play_10';
}
```

> **Important:** `evaluateEndGameAchievements` runs **before** `GameService::createGame`, hence the `+ 1`. Decide whether **cancelled** matches count (`game_user` includes them).

### 8.4 Triggered during the match

1. In `evaluateMidGameAchievements`, read the context, check the user does not have it and `attach` it:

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

2. **Call it where the event happens**, for registered users only.
3. **Emit the notification yourself**: `RoomStateUpdated` with `achievementsUnlocked` (fourth constructor parameter). Otherwise it is saved silently.

---

## 9. Final checklist

- [ ] Unique lowercase `ach_…` ID.
- [ ] Added to the `all` list in `config/game/achievements.php` and seeder run.
- [ ] Condition written.
- [ ] New data: statistic initialised, incremented and in `$playersData`.
- [ ] Mid-match: `RoomStateUpdated` emitted with `achievementsUnlocked`.
- [ ] Entry in `achievements.ts` with the **same ID**, `active: true`.
- [ ] Image in `public/achievements/`.
- [ ] Tested with a registered user in a finished match.
- [ ] Documented in "Current catalogue".

---

## 10. Common mistakes

| Symptom | Likely cause |
| --- | --- |
| Foreign key error at match end. | ID not in `achievements`: run the seeder. |
| Never unlocks. | Guest, cancelled match, did not win, or data missing from `$playersData`. |
| Unlocks but **no notice** or title. | Missing in `achievements.ts` or different ID. |
| Shows "Coming soon…". | `active: false`. |
| Cumulative one unlocks a match late. | Forgot the `+ 1`. |
| Mid-match one does not notify. | Not included in `RoomStateUpdated`. |
| Server changes not visible. | Restart `backend`, `worker`, `reverb`; rebuild the frontend. |

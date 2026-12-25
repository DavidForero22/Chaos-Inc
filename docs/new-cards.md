🌐 **English** · [Español](new-cards.es.md)

[⬅️ Back to the README](../README.md)

# Guide: creating a new card

Step-by-step guide to add a card to Chaos Resources from start to finish: configuration, rules, effect, database, frontend and testing.

> Read [`cards-system.md`](cards-system.md) first to understand the catalogue, the deck and the "play a card" flow. This guide assumes that context.

**Files usually touched**

| Layer | File | When |
| --- | --- | --- |
| Backend | `config/game/cards.php` | **Always**: defines the card. |
| Backend | `app/Services/Game/Engine/CardValidationService.php` | **Always**: usage rules. |
| Backend | `app/Services/Game/Actions/CardEffectService.php` | **Always**: effect. |
| Backend | `app/Services/Game/Actions/GameActionService.php` | **Always**: links the card to validation and effect. |
| Backend | `database/seeders/CardSeeder.php` (run, not edited) | **Always**: registers the card in MySQL. |
| Backend | `LiveGameService`, `PlayActionRequest`, `config/game/perks.php`, `MyDataResource`, `GameDataResource` | For a new **passive**. |
| Backend | `GameReactionService`, a new *job*, resources | If another player must **respond**. |
| Frontend | `public/cards/{image}` | **Always**. |
| Frontend | `data/game/cards.ts` and `data/game/cardNotifications.ts` | **Always**. |
| Frontend | `hooks/game/players/useCardPlayability.ts` and `useOpponentTargeting.ts` | If the card has usage conditions. |
| Frontend | `data/game/perks.ts`, `data/game/passiveCards.ts`, `types/live-game.ts`, … | For a new **passive**. |

---

## Table of contents

1. [Before you start: decide the kind of card](#1-before-you-start-decide-the-kind-of-card)
2. [Step 1: define the card in the catalogue](#2-step-1-define-the-card-in-the-catalogue)
3. [Step 2: usage rules (validation)](#3-step-2-usage-rules-validation)
4. [Step 3: effect](#4-step-3-effect)
5. [Step 4: link it in `GameActionService`](#5-step-4-link-it-in-gameactionservice)
6. [Step 5: register it in the database](#6-step-5-register-it-in-the-database)
7. [Step 6: the frontend](#7-step-6-the-frontend)
8. [Variants](#8-variants)
9. [Step 7: test](#9-step-7-test)
10. [Full example: "Café Doble"](#10-full-example-café-doble)
11. [Final checklist](#11-final-checklist)
12. [Common mistakes](#12-common-mistakes)

---

## 1. Before you start: decide the kind of card

| Kind | Current examples | Extra work over the base |
| --- | --- | --- |
| **Immediate effect** | Tea, Steal, Friday beers | None: validation + effect + frontend. |
| **With another player's response** | Attack, Surprise inspection, Sabotage | Pending state, resolution *job* and reaction endpoint ([8.2](#82-card-with-a-response-window)). |
| **Passive (equipment)** | Shield, Spyglass, Luck | New state in the passives hash and several registration points ([8.1](#81-new-passive)). |
| **Chaotic** | Crazy monkeys, Resurrection | `category = chaotic` and sacrifice validation ([8.3](#83-chaotic-card)). |

Before touching code, define the **rules** precisely: who does it affect? When can it **not** be played? What if the target is dead, disconnected, has no cards…? Each "cannot" is a check on the server **and** another on the client.

```mermaid
flowchart LR
    A["1. Catalogue"] --> B["2. Validation"] --> C["3. Effect"] --> D["4. Link in<br/>GameActionService"]
    D --> E["5. Database"] --> F["6. Frontend"] --> G["7. Testing"]
```

---

## 2. Step 1: define the card in the catalogue

Add an entry at the end of the `cards` array in [`config/game/cards.php`](../backend/config/game/cards.php):

```php
// ─── 18. CAFÉ DOBLE ──────────────────────────
[
    'id'           => 18,
    'type'         => 'heal',
    'target'       => 'self',
    'base_name'    => 'Café Doble',
    'icons'        => ['self', 'heal'],
    'count'        => 3,
    'image'        => 'double_coffee.png',
    'category'     => 'normal',
],
```

Its texts go in `backend/lang/es/cards.php`, under the same `id` (and in every other language):

```php
18 => [
    'name'        => 'Café Doble',
    'description' => 'Reduce tu propio estrés en 2 puntos.',
    'lore'        => 'Ya no recuerdas el último día en que dormiste ocho horas.',
],
```

| Field | How to choose it |
| --- | --- |
| `id` | The **next free integer** (18 today). The card's permanent identity: **never renumber or reuse**, it is stored in `game_card_usage` and `user_discovered_cards` and written in code. |
| `type` | `attack`, `heal`, `default` or `perk`. Another value needs a **migration** (MySQL `enum`) and a colour in `Card.tsx`. |
| `target` | `self`, `opponent`, `opponents`, `all` or `none`. |
| `icons` | Subset of the icon list. Convention: target first, then action. |
| `count` | Copies in the deck. **Changes the balance**: the base deck has 94 cards. Ignored if chaotic. |
| `image` | File name in `frontend/public/cards/` (step 6). |
| `category` | `normal` or `chaotic`. |

> Only `base_name`, `type` and `category` are copied to the `cards` table.

---

## 3. Step 2: usage rules (validation)

In [`CardValidationService`](../backend/app/Services/Game/Engine/CardValidationService.php) add a method that **throws a `GameException` if the move is illegal** and returns nothing otherwise. If another card's rules apply, call the existing method (e.g. `validateHeal`).

```php
public function validateDoubleHeal(string $roomId, int $playerId): void
{
    $stress = (int) (Redis::hget("room:{$roomId}:player:{$playerId}:info", 'stress') ?? 0);

    if ($stress <= 0) {
        throw new GameException(
            GameException::INVALID_ACTION,
            "No tienes estrés que curar.",
            422
        );
    }
}
```

- Use the right constant (`INVALID_TARGET`, `INVALID_ACTION`) and HTTP `422`.
- **Do not change state in validation.**
- `playAction` already checks your turn, no pending attack or sabotage, target in the room and card in hand.
- Usual checks: not yourself, target alive (`is_dead`), connected (`is_online`), has cards, in range (`CombatService::getDistance`, `getPlayerRange`), passive limit (`checkPerkLimit`), sacrificed card (`CardHelper::checkSacrificeCardExists`).

---

## 4. Step 3: effect

In [`CardEffectService`](../backend/app/Services/Game/Actions/CardEffectService.php) add the method that **applies** the effect in Redis:

```php
public function applyDoubleHeal(string $roomId, int $playerId): void
{
    $infoKey = "room:{$roomId}:player:{$playerId}:info";

    $healed = min(2, (int) (Redis::hget($infoKey, 'stress') ?? 0));

    if ($healed > 0) {
        Redis::hincrby($infoKey, 'stress', -$healed);
        Redis::hincrby("room:{$roomId}:player:{$playerId}:stats", 'healing_done', $healed);
    }
}
```

- The effect runs **after** validating and **before** removing the card; if it throws, the card is not consumed.
- **Damage:** never change `stress` directly; use `CombatService::applyDamageAndCheck($roomId, $attacker, $target)`.
- **Statistics:** update the relevant ones in `room:{id}:player:{pid}:stats`. `cards_played`, `passives_played` and per-card usage are already recorded by `playAction`.
- If you **move cards** between hands, record the discovery (see `applySteal`).
- Player log messages are generated by the frontend from `card_action`.

---

## 5. Step 4: link it in `GameActionService`

[`GameActionService::playAction`](../backend/app/Services/Game/Actions/GameActionService.php) has **two `match` blocks** on `$cardBaseId`. Add a branch to each:

```php
// Validation match
match ($cardBaseId) {
    // …
    18 => $this->cardValidationService->validateDoubleHeal($roomId, $playerId),   // ← new
    default => null,
};

// Effect match
match ($cardBaseId) {
    // …
    18 => $this->cardEffectService->applyDoubleHeal($roomId, $playerId),           // ← new
    default => null,
};
```

> **Forget a branch and you will see no error**: the card is consumed and does nothing. The most common mistake.

---

## 6. Step 5: register it in the database

`game_card_usage` and `user_discovered_cards` have **foreign keys** to `cards.id`. If the card is missing, **saving a match where it was used fails**.

`CardSeeder` reads the catalogue and does `updateOrCreate` by `id`, so it is **idempotent**:

```bash
php artisan db:seed --class=CardSeeder
# With Docker (development)
docker compose exec backend php artisan db:seed --class=CardSeeder
```

In Docker deployments the entrypoint runs `migrate --force --seed` on every start of `backend`. Then **restart the long-running processes**: `docker compose restart backend worker reverb`.

> Matches **already started** keep their deck.

---

## 7. Step 6: the frontend

### 7.1 Image

Add the file named in `image` to [`frontend/public/cards/`](../frontend/public/cards/) (PNG, same proportions).

### 7.2 Name and notification (mandatory)

Add the card to `CARD_NAMES` in [`data/game/cards.ts`](../frontend/src/data/game/cards.ts) and its name to `locales/es/game.json` (`cards` group), same as in `lang/es/cards.php`: notifications and passives read it from there.

```ts
get 18() { return t("game:cards.18"); },
```

Then add the card in [`data/game/cardNotifications.ts`](../frontend/src/data/game/cardNotifications.ts). **Without it, playing the card produces no notification or log line.**

```ts
18: { type: "heal", icon: "heal", scope: "self" },
```

| Field | Values |
| --- | --- |
| `type` | `attack` \| `heal` \| `perk` \| `default`: picks the message template in `useGameEventParser`. |
| `icon` | Notification icon. |
| `scope` | `single` \| `all` \| `opponents` \| `self`. |

### 7.3 When it can be played

In [`useCardPlayability.ts`](../frontend/src/hooks/game/players/useCardPlayability.ts) add the condition that disables the card, mirroring the server validation:

```ts
const isDoubleHealDisabled = card.card_id === 18 && me.stress <= 0;

const isCardSpecificDisabled =
    isHealDisabled ||
    // …
    isDoubleHealDisabled;   // ← add to the list
```

For **targeted** cards with special rules, also update [`useOpponentTargeting.ts`](../frontend/src/hooks/game/players/useOpponentTargeting.ts) and the filter in [`OpponentsBoard.tsx`](../frontend/src/components/game/board/OpponentsBoard.tsx).

### 7.4 What works on its own

The card is **drawn**, **played** according to `target`, shown in the **gallery** and `GET /cards` catalogue, and counted in the **statistics** without further changes.

---

## 8. Variants

### 8.1 New passive

A passive keeps state in `room:{id}:player:{pid}:perks`. Example: `has_headphones`.

**Backend**

1. [`LiveGameService::assignRolesAndCards`](../backend/app/Services/Game/LiveGameService.php): initialise the key to 0.
2. [`config/game/perks.php`](../backend/config/game/perks.php): add to `allowed_keys` with its card `id` (lets you discard it).
3. [`PlayActionRequest`](../backend/app/Http/Requests/Game/PlayActionRequest.php): add to the `in:` rule of `perk_key` (lets *Cutback* target it).
4. [`MyDataResource`](../backend/app/Http/Resources/MyDataResource.php) and [`GameDataResource`](../backend/app/Http/Resources/GameDataResource.php): expose it with `CastHelper::toBool`.
5. [`CardValidationService::checkPerkLimit`](../backend/app/Services/Game/Engine/CardValidationService.php): count it and call it from the card's validation; block equipping it twice.
6. And **wherever it has effect**, plus the card effect that does `hset … has_headphones 1`.

**Frontend**

1. [`types/live-game.ts`](../frontend/src/types/live-game.ts): `has_headphones: boolean` in `PlayerPerks`.
2. [`data/game/perks.ts`](../frontend/src/data/game/perks.ts): entry in `PERKS_DICTIONARY` (`cardType` = **card id**).
3. [`data/game/passiveCards.ts`](../frontend/src/data/game/passiveCards.ts): add the ID to `PASSIVE_CARD_IDS`.
4. [`useCardPlayability.ts`](../frontend/src/hooks/game/players/useCardPlayability.ts): add to `myActivePerksCount`, `anyOpponentHasPerks` and disable when equipped.
5. [`usePlayerActions.ts`](../frontend/src/hooks/game/players/usePlayerActions.ts): add to `hasEquippedPerks`.

### 8.2 Card with a response window

1. In the **effect**, save a pending state in Redis (`room:{id}:pending_…`) with a **unique token** and dispatch a resolution *job* with an **18 s** delay.
2. The **job** (`app/Jobs/`) checks that the pending state **still exists and the token matches**; otherwise it is ignored. If it matches, apply the default outcome.
3. The **response action** (method in `GameReactionService`, `LiveGameController` and a route) validates who answers, applies the result, clears the state and calls `TurnService::resumeTurnTimer`.
4. `playAction` already **pauses the clock** for `pending_attack`, `pending_sabotage` or `pending_multi_attack`. Add your state to that check (`$needsReaction`) and to the "something pending" checks.
5. Expose it in the resources and consume it in the frontend (reaction modal, `useGameTimers`, `useCardPlayability`).

Windows and timings are described in [`rooms.md`](rooms.md#64-reactions).

### 8.3 Chaotic card

1. `'category' => 'chaotic'`. `count` is ignored; the source of chaotic cards is `config/game/chaotic.php` (see [`cards-system.md`](cards-system.md#9-chaotic-cards)).
2. Start its validation with `CardHelper::checkSacrificeCardExists($roomId, $playerId, $sacrificeCardId)`.
3. The frontend needs nothing: magenta border and sacrifice mode.

---

## 9. Step 7: test

**Debug rooms** (`is_debug`, admins only) let you test without waiting for the card to show up:

<p align="center">
  <img src="assets/debug-tools.gif" alt="Debug room tools" width="820">
</p>

1. As admin, create a debug room and start with 3 players.
2. Open the board's debug tools: the card picker reads `GET /api/v1/cards`, so **your new card appears automatically** and can be added to any hand (`changes[].add_cards`).
3. You can also set stress, kill a player or force a victory.
4. In debug rooms `RoomLogger` writes to the Laravel log.

**Always test**

| Test | Check |
| --- | --- |
| Normal case | Plays, does what it says, leaves the hand, everyone is notified. |
| Each validation rule | Server rejects with `422` **and** the client disables the card. |
| Out of turn | `403 NOT_YOUR_TURN`. |
| Edge targets | Dead, disconnected, no cards, yourself. |
| Shield / Dodge | Interaction with defences. |
| Disconnection during the effect | The job resolves any pending state. |
| Match end | It is saved and the card shows as discovered. |
| Gallery | Shows `???` until discovered. |

---

## 10. Full example: "Café Doble"

> **Illustrative** card: not in the repository.

| # | File | Change |
| :-: | --- | --- |
| 1 | `config/game/cards.php` | `id => 18`, `type => heal`, `target => self`, `count => 3`. |
| 2 | `CardValidationService` | `validateDoubleHeal` (or reuse `validateHeal`). |
| 3 | `CardEffectService` | `applyDoubleHeal`: −2 stress and `healing_done`. |
| 4 | `GameActionService` | Branch `18` in both `match` blocks. |
| 5 | Database | `db:seed --class=CardSeeder` and restart `backend`, `worker`, `reverb`. |
| 6 | `public/cards/double_coffee.png` | Image. |
| 7 | `cards.ts` and `cardNotifications.ts` | `get 18()` and `18: { type: "heal", … }`. |
| 8 | `useCardPlayability.ts` | Disabled if `me.stress <= 0`. |

A **passive variant**, "Headphones" (`has_headphones`, *immune to Sabotage*), would add the [8.1](#81-new-passive) registrations and a check in `validateSabotage`.

---

## 11. Final checklist

**Backend**

- [ ] Entry in `config/game/cards.php` with a new `id`.
- [ ] Validation method and branch in the first `match`.
- [ ] Effect method and branch in the second `match`.
- [ ] `CardSeeder` run and processes restarted.
- [ ] Passive: key initialised, in `perks.php`, `PlayActionRequest`, both resources and `checkPerkLimit`.
- [ ] Response: pending state with token, job, reaction action and turn pause.

**Frontend**

- [ ] Image in `public/cards/`.
- [ ] Name in `cards.ts` and entry in `cardNotifications.ts`.
- [ ] Conditions in `useCardPlayability.ts` (and targeting).
- [ ] Passive: types, `perks.ts`, `passiveCards.ts` and counts.
- [ ] New icon: `CardIconType`, `ICON_MAP` in `Card.tsx` and `iconGuide.ts`.

**Testing**

- [ ] Tested in a debug room, with edge cases.
- [ ] The match is saved and the card shows as discovered.

---

## 12. Common mistakes

| Symptom | Likely cause |
| --- | --- |
| The card is used and **does nothing**. | Missing branch in one of the two `match` blocks. |
| The match **is not saved**, foreign key error. | `CardSeeder` was not run. |
| The new card **never appears**. | Processes not restarted, the deck already existed, or low `count`. |
| **No notification** or log. | Missing entry in `cardNotifications.ts`. |
| Broken image. | `image` does not match the file. |
| Playable but the server answers `422`. | Rule not mirrored in `useCardPlayability.ts`. |
| A chaotic card never shows up. | `DeckService` injection is random (see [`cards-system.md`](cards-system.md#9-chaotic-cards)); in tests add it with the debug tool. |
| *Cutback* cannot pick the new passive. | Key missing in `PlayActionRequest` or in `anyOpponentHasPerks`. |
| `type` fails on migrations/seeders. | A `type` not in the `enum`: needs a migration. |

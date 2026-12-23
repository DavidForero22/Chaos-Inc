🌐 **English** · [Español](cards-system.es.md)

[⬅️ Back to the README](../README.md)

# Card system

This document explains how Chaos Resources cards work: where they are defined, how the deck is built and dealt, what happens when a card is played, how usage and discoveries are recorded, and how the frontend shows them.

> To **add a new card**, follow the step-by-step guide in [`new-cards.md`](new-cards.md). This document is the reference for what already exists. Card names and texts are in Spanish, as in the game.

**Reference source code**

| Piece | File |
| --- | --- |
| Card catalogue | [`config/game/cards.php`](../backend/config/game/cards.php) |
| Allowed passives | [`config/game/perks.php`](../backend/config/game/perks.php) |
| Chaotic cards (probability) | [`config/game/chaotic.php`](../backend/config/game/chaotic.php) |
| Deck and dealing | [`DeckService`](../backend/app/Services/Game/Engine/DeckService.php) |
| Playing a card | [`GameActionService`](../backend/app/Services/Game/Actions/GameActionService.php) |
| Usage rules (validation) | [`CardValidationService`](../backend/app/Services/Game/Engine/CardValidationService.php) |
| Effects | [`CardEffectService`](../backend/app/Services/Game/Actions/CardEffectService.php) |
| Hand, discards and limit | [`PlayerHandService`](../backend/app/Services/Game/Engine/PlayerHandService.php) |
| Reactions (dodge, sabotage…) | [`GameReactionService`](../backend/app/Services/Game/Actions/GameReactionService.php) |
| Card gallery | [`GalleryService`](../backend/app/Services/GalleryService.php), [`CardHelper`](../backend/app/Support/CardHelper.php) |

---

## Table of contents

1. [Overview](#1-overview)
2. [Anatomy of a card](#2-anatomy-of-a-card)
3. [Current catalogue](#3-current-catalogue)
4. [The deck](#4-the-deck)
5. [Card instances and the hand](#5-card-instances-and-the-hand)
6. [Playing a card](#6-playing-a-card)
7. [Rules and effects of each card](#7-rules-and-effects-of-each-card)
8. [Passives (equipment)](#8-passives-equipment)
9. [Chaotic cards](#9-chaotic-cards)
10. [Usage, statistics and discoveries](#10-usage-statistics-and-discoveries)
11. [Cards in the frontend](#11-cards-in-the-frontend)

---

## 1. Overview

<p align="center">
  <img src="assets/hand.png" alt="Hand of cards during a match" width="820">
</p>

```mermaid
flowchart LR
    CFG["config/game/cards.php<br/>(source of truth)"] --> DECK["DeckService<br/>builds the deck"]
    CFG --> API["GET /cards<br/>GET /gallery"]
    CFG --> SEED["CardSeeder"] --> DB[("cards table<br/>(MySQL)")]
    DECK --> REDIS[("Redis<br/>deck and hands")]
    REDIS --> PLAY["GameActionService<br/>validate and apply"]
    PLAY --> STATS["statistics and<br/>discoveries"]
    STATS --> DB2[("game_card_usage<br/>user_discovered_cards")]
```

- **The catalogue lives in a PHP configuration file**, not in the database. It is the only source of truth for what a card *is* (name, text, copies, image…).
- The MySQL **`cards`** table is only a **minimal mirror** (`id`, `base_name`, `type`, `category`) filled by `CardSeeder`, so that `game_card_usage` and `user_discovered_cards` can have foreign keys and analytics work.
- **Behaviour is not in the configuration** but in code: each card is identified by its numeric `id`, and two `match` blocks in `GameActionService` link it to its validation rule and effect.
- During a match the deck and hands live in **Redis** (see [`rooms.md`](rooms.md)).

---

## 2. Anatomy of a card

```php
[
    'id'           => 1,
    'type'         => 'attack',
    'target'       => 'opponent',
    'base_name'    => 'Ataque',
    'display_name' => 'Ataque',
    'description'  => 'Inflige 1 punto de estrés a un oponente vivo dentro de tu rango de visión.',
    'lore'         => 'Al contable le cayó una grapadora en la cabeza.',
    'icons'        => ['opponent', 'attack'],
    'count'        => 28,
    'image'        => 'attack.png',
    'category'     => 'normal',
],
```

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | unique integer | Card identity. Used in code (`match`), database (foreign keys) and frontend. **Never change or reuse it.** |
| `type` | `attack` \| `heal` \| `default` \| `perk` | Mechanical classification. Sets the border colour and notification type. A MySQL `enum`. |
| `target` | `self` \| `opponent` \| `opponents` \| `all` \| `none` | Who it affects. The **frontend** uses it to decide between a "use" button and picking a rival. The server does **not** read it. |
| `base_name` | text | "Mechanical" name. Stored in the database and used in analytics. |
| `display_name` | text | Name the player sees. |
| `description` | text | Rule description. |
| `lore` | text | Humorous flavour text. |
| `icons` | list | Card icons (below). |
| `count` | integer | **Copies in the deck.** Ignored for chaotic cards. |
| `image` | file name | Image in `frontend/public/cards/`. |
| `category` | `normal` \| `chaotic` | Chaotic cards are not in the base deck and require a sacrifice. |

### Accepted values

**`type`**

| Value | Meaning | Border colour |
| --- | --- | --- |
| `attack` | Deals stress. | Red |
| `heal` | Reduces stress (or revives). | Green |
| `perk` | Equipped permanently (passive). | Yellow |
| `default` | Utility: steal, block, dodge, sabotage… | Blue-grey |

Cards with `category = chaotic` are painted **magenta** with a glow, whatever their type.

**`target`**

| Value | How it is played |
| --- | --- |
| `self` | "Use" button; the client sends the player's own ID as target. |
| `opponent` | Select the card, then a rival. |
| `opponents` | "Use" button; affects every rival. |
| `all` | "Use" button; affects everyone, including the player. |
| `none` | "Use" button; no target. |

**`icons`** (`CardIconType`): `self`, `opponent`, `opponents`, `all`, `attack`, `heal`, `dodge`, `block`, `steal`, `discard`, `perk`. Drawn with `react-icons` in the `Card` component and explained in the icon guide (`data/ui/iconGuide.ts`).

---

## 3. Current catalogue

17 cards: 14 normal (94 copies in the deck) and 3 chaotic.

| ID | Card | Type | Target | Copies | % of deck | Effect |
| :-: | --- | --- | --- | :-: | :-: | --- |
| 1 | Ataque (attack) | `attack` | `opponent` | 28 | 29.8% | 1 stress to an opponent within range. |
| 2 | Té (tea) | `heal` | `self` | 7 | 7.4% | −1 own stress. |
| 3 | Evasión (dodge) | `default` | `self` | 11 | 11.7% | Avoids an attack (reaction only). |
| 4 | Robo (steal) | `default` | `opponent` | 5 | 5.3% | Steals a random card from an opponent. |
| 5 | Escudo (shield) | `perk` | `self` | 4 | 4.3% | Blocks the next attack. |
| 6 | Laxante (laxative) | `default` | `opponent` | 4 | 4.3% | Blocks a rival's next turn. |
| 7 | Inspección Sorpresa (surprise inspection) | `attack` | `opponents` | 6 | 6.4% | Mass attack on every opponent. |
| 8 | Viernes de Cañas (Friday beers) | `heal` | `all` | 3 | 3.2% | −1 stress to every living player. |
| 9 | Sabotaje (sabotage) | `default` | `opponent` | 6 | 6.4% | Forces a rival to discard a card. |
| 10 | Catalejo (spyglass) | `perk` | `self` | 3 | 3.2% | +1 range (stacks up to +2). |
| 11 | Teletrabajo (remote work) | `perk` | `self` | 3 | 3.2% | Others see you at +1 distance. |
| 12 | Recorte (cutback) | `default` | `opponent` | 8 | 8.5% | Removes an opponent's passive. |
| 13 | Riñonera (bum bag) | `perk` | `self` | 3 | 3.2% | +1 hand limit. |
| 14 | Suerte (luck) | `perk` | `self` | 3 | 3.2% | 50% chance of an extra card at turn start. |
| 15 | Monos Locos (crazy monkeys) | `default` | `opponents` | — | — | *(chaotic)* Steals cards from all opponents. |
| 16 | Lanzapatatas 3000 (potato launcher) | `perk` | `self` | — | — | *(chaotic)* Unlimited basic attacks at distance 1. |
| 17 | Resurrección (resurrection) | `default` | `opponent` | — | — | *(chaotic)* Revives an eliminated player. |

By type, the base deck has 34 attack, 34 utility, 16 passive and 10 healing cards.

<p align="center">
  <img src="../frontend/public/cards/attack.png" alt="Attack" width="120">
  <img src="../frontend/public/cards/heal.png" alt="Tea" width="120">
  <img src="../frontend/public/cards/dodge.png" alt="Dodge" width="120">
  <img src="../frontend/public/cards/shield.png" alt="Shield" width="120">
  <img src="../frontend/public/cards/monkeys.png" alt="Crazy monkeys" width="120">
</p>

---

## 4. The deck

### 4.1 Building

`DeckService::buildDeck()` runs when the match starts:

1. Walks the catalogue and **skips chaotic cards**.
2. Creates as many **instances** of each card as its `count`.
3. **Shuffles** the deck.
4. With a configurable probability tries to **inject a chaotic card** ([section 9](#9-chaotic-cards)).

The result is stored as JSON in `room:{id}:deck` (24 h). On each `/sync` the frontend only receives the **number** of cards left (`deck_count`).

### 4.2 Dealing

| Moment | Cards |
| --- | --- |
| Match start | **3** to each player (`initialDeal`). |
| First turn | The Boss, who starts, draws **2** more (5 in total). |
| Every turn | **2** cards (`drawCardsForPlayer`). |
| With the Luck passive | 50% chance of drawing **3**. |

Cards are always drawn from the top (`array_shift`).

### 4.3 Empty deck

If the deck runs out while dealing, **a brand new full deck is built**. Discarded cards are **not recycled**: they disappear. So deck proportions reset each time and the total number of cards in play is not preserved.

---

## 5. Card instances and the hand

The catalogue describes *what* a card is; an instance is *one specific copy*:

```json
{
  "id": "1_65f3a9c2b1e4e1.84392011",
  "card_id": 1,
  "type": "attack",
  "target": "opponent",
  "base_name": "Ataque",
  "name": "Ataque",
  "description": "Inflige 1 punto de estrés a un oponente…",
  "lore": "Al contable le cayó una grapadora en la cabeza.",
  "icons": ["opponent", "attack"],
  "image": "attack.png",
  "category": "normal"
}
```

| Field | Meaning |
| --- | --- |
| `id` | **Unique copy** identifier (`uniqid("{card_id}_", true)`). What the client sends to play, discard or react. |
| `card_id` | Catalogue ID, used by the game logic. |
| `name` | Copy of `display_name`. |
| Rest | Copy of the catalogue data at the time the deck was built. |

- **The instance is copied when the deck is built.** Changing the catalogue does not affect matches that already have a deck in Redis.
- Each player's **hand** is a JSON list in `room:{id}:player:{pid}:hand`. Opponents only see the **count** (`cards_count`).
- Cards **change hands** with *Robo* and *Monos Locos*, and **leave the match** when played, discarded or sabotaged.

### Hand limit

`max = max(1, (max_stress + 1) − current_stress) + bum bag` (1 if held), with max stress 5 for the Boss or acting boss and 4 for the rest. The more stress, the fewer cards. To end a turn over the limit you must discard with `POST /discard`; the server will not let you pass otherwise, and on timeout it trims the hand itself (`enforceHandLimit`). If a player **discards their whole hand**, their turn ends.

---

## 6. Playing a card

`POST /rooms/{id}/action` with `card_id` (the instance), `target_id` and, depending on the card, `perk_key` and `sacrifice_card_id`.

```mermaid
flowchart TD
    A["POST /action"] --> B{"My turn and no<br/>pending attack or sabotage?"}
    B -->|"no"| X["Error 403 / 422"]
    B -->|"yes"| C{"Target in the room<br/>and card in my hand?"}
    C -->|"no"| X
    C -->|"yes"| D["match by card_id: VALIDATE<br/>CardValidationService"]
    D -->|"breaks a rule"| X
    D -->|"ok"| E["match by card_id: APPLY EFFECT<br/>CardEffectService"]
    E --> F["Remove the card from the hand<br/>(and the sacrificed one)"]
    F --> G["Statistics: cards_played,<br/>card_usage, passives_played"]
    G --> H{"Is an answer<br/>pending?"}
    H -->|"yes"| I["Pause the turn clock"]
    H -->|"no"| J["Continue"]
    I --> K["RoomStateUpdated event<br/>with card_action"]
    J --> K
```

Key points of [`GameActionService::playAction`](../backend/app/Services/Game/Actions/GameActionService.php):

- There are **two `match` blocks on `card_id`**: one to **validate** and one to **apply**. Validation first (on failure a 422 `GameException` and nothing changes).
- The card is **removed from the hand after** applying the effect.
- The server **always requires `target_id`**; for self-use cards the client sends the player's own ID.
- If the effect leaves a pending state (`pending_attack`, `pending_multi_attack` or `pending_sabotage`), the turn clock pauses until resolved (see [`rooms.md`](rooms.md#64-reactions)).
- The event includes `card_action` (`card_id`, `source`, `target`), used by the frontend to animate and notify.

> **A `card_id` with no `match` branch does not fail**: `default => null` neither validates nor applies anything, but the card **is still consumed**.

---

## 7. Rules and effects of each card

Besides these, `playAction` requires it to be your turn and the target to be in the room.

| ID | Card | Validation | Effect |
| :-: | --- | --- | --- |
| 1 | Attack | Not yourself. First attack: target within range. Extra attack in the turn: only with the potato launcher at distance 1. | Marks the attack as used. With **Shield**: it breaks, no damage. If the target holds a **Dodge**: pending, 18 s window. Otherwise **1 stress**. |
| 2 | Tea | Stress > 0. | −1 stress and `healing_done` +1. |
| 3 | Dodge | Cannot be played through `/action` (`INVALID_ACTION`). | Used as a **reaction** in `/react` or `/react-multi`. |
| 4 | Steal | Not yourself; target has cards. *(No range required.)* | Moves a random card to your hand and records its discovery. |
| 5 | Shield | Target = yourself; no active shield; passive limit. | `has_shield = 1`. |
| 6 | Laxative | Not yourself; target alive and not already blocked. | `is_blocked = 1`: on their turn they face the luck challenge. |
| 7 | Surprise inspection | No mass attack already used this turn. | Hits every living, connected rival (no range limit): breaks shields, opens a window for dodgers, damages the rest. |
| 8 | Friday beers | Some living player with stress > 0. | −1 stress to each. |
| 9 | Sabotage | Target other than yourself, alive, connected, with cards. | `must_discard` + `pending_sabotage`; the target discards, or a random card goes after 18 s. |
| 10 | Spyglass | `vision_bonus` < 2; if first, passive limit. | `vision_bonus` +1 (range = 1 + bonus). |
| 11 | Remote work | Target = yourself; not already equipped; passive limit. | `has_distance = 1`. |
| 12 | Cutback | Not yourself; `perk_key` required; target must have that passive. | Sets it to 0 (and resets the luck streak if it was Luck). |
| 13 | Bum bag | Not equipped; passive limit. | `has_storage = 1`. |
| 14 | Luck | Not equipped; passive limit. | `has_luck = 1`. |
| 15 | Crazy monkeys | Valid sacrificed card. | Steals from each living, connected opponent: **3** if there is 1, **2** if there are 2, **1** if 3 or more. |
| 16 | Potato launcher | Sacrifice; not already equipped; passive limit. | `has_potato_launcher = 1`. |
| 17 | Resurrection | Sacrifice; target **dead** and not yourself. | Revives with `stress = 2`, no skipped turn or block. |

> The Resurrection card says "revives with 2 health", but the code sets **2 stress**. For a regular player (max 4) that is 2 health; for the Boss (max 5), 3.

### How damage works

All damage goes through [`CombatService::applyDamageAndCheck`](../backend/app/Services/Game/Engine/CombatService.php): +1 stress and, at the maximum (5 Boss, 4 others), the target is **eliminated**, `killer_name` is recorded, the attacker gets an elimination and victory is checked.

### Distance and range

The table is round. Distance is the shortest way between seats (counting only **living, connected** players) plus 1 if the target has **Remote work**. Range is `1 + vision_bonus` (**Spyglass**). An attack requires `distance ≤ range`.

---

## 8. Passives (equipment)

`perk` cards are **equipped** and stay until removed, in the hash `room:{id}:player:{pid}:perks`.

| Key | Card | Value | Effect |
| --- | --- | :-: | --- |
| `has_shield` | Shield | 0 / 1 | Absorbs the next attack and is consumed. |
| `vision_bonus` | Spyglass | 0–2 | Adds to range. |
| `has_distance` | Remote work | 0 / 1 | +1 to the distance others see. |
| `has_storage` | Bum bag | 0 / 1 | +1 hand limit. |
| `has_luck` | Luck | 0 / 1 | 50% extra card at turn start. |
| `has_potato_launcher` | Potato launcher | 0 / 1 | Extra basic attacks at distance 1. |
| `is_blocked` | *(state, not a passive)* | 0 / 1 | Pending luck challenge (Laxative). |

**Limit of 3 passives.** `checkPerkLimit` counts how many of the six passives (potato launcher included) are active and refuses a fourth. *Spyglass* is special: its second level (+2) **takes no new slot**.

**How they are lost:** with a rival's **Cutback**, by discarding them with `POST /discard-perks` (on your own turn; only keys in [`config/game/perks.php`](../backend/config/game/perks.php)), or consumed (Shield). Losing *Luck* resets the extra draw streak (`luck_streak`), which unlocks an achievement.

---

## 9. Chaotic cards

Cards with `category = chaotic` (Crazy monkeys, Potato launcher, Resurrection) are special:

- **Not in the base deck** (skipped in `buildDeck`; `count` ignored).
- With probability `chance_per_cycle` (**15%**, `config/game/chaotic.php`) one random chaotic card is **injected** at a random position between `min_position` (**40**) and the end, every time a deck is built.
- **Playing one requires sacrificing another card** (`sacrifice_card_id`). Both are removed.
- The frontend shows them with a magenta border and a sacrifice selection mode.

---

## 10. Usage, statistics and discoveries

### Usage statistics

When a card is played, `playAction` records in Redis:

| Where | What |
| --- | --- |
| `…:player:{pid}:stats` → `cards_played` | General counter. Includes dodges used as a reaction; sacrifices and discards do not count. |
| `…:player:{pid}:stats` → `passives_played` | If the card is a `perk`. |
| `…:player:{pid}:card_usage` → `card_{id}` | Times each card was played. |

At match end `GameService::createGame` saves to MySQL each player's statistics (`game_user`) and per-card usage (**`game_card_usage`**). They feed match history, the profile charts, the gallery's "times played" and the admin **top 10 cards**.

### Discoveries and gallery

<p align="center">
  <img src="assets/gallery.png" alt="Gallery of discovered cards" width="820">
</p>

Players **discover** cards the first time they see them in their hand:

1. At match start, registered users' discovered cards are loaded into `room:{id}:player:{pid}:known_cards`.
2. Each time a card not in `known_cards` reaches their hand (initial deal, turn draw, *Steal*, *Crazy monkeys*, debug), it is added to `new_cards`.
3. At match end `new_cards` are saved with `insertOrIgnore` into **`user_discovered_cards`**.
4. **Guests save no discoveries**.

`GET /gallery` returns the **whole catalogue**: full data if discovered, otherwise `{ id, display_name: "???", is_discovered: false }`. A new card therefore appears locked for everyone.

### Related endpoints

| Route | Access | Returns |
| --- | --- | --- |
| `GET /api/v1/cards` | Public | The full catalogue (`CardCatalogResource`). Used by the debug tool. |
| `GET /api/v1/gallery` | Authenticated | Cards (discovery and times played), roles, endings and unlocked extras. |

---

## 11. Cards in the frontend

The server decides; the client **replicates part of the rules only to guide the player** (disabling impossible cards, highlighting valid targets). Those copies must stay in sync with the backend.

| Responsibility | File |
| --- | --- |
| Drawing a card | `components/game/ui/Card.tsx` |
| Hand, selection and sacrifice mode | `components/game/player/PlayerHand.tsx` |
| When a card is disabled | `hooks/game/players/useCardPlayability.ts` |
| Valid targets for the selected card | `hooks/game/players/useOpponentTargeting.ts`, `components/game/board/OpponentsBoard.tsx` |
| "Use" button, discard and end turn | `hooks/game/players/usePlayerActions.ts` |
| Calling `/action` and reactions | `store/game/useGameActions.ts` |
| Notification and log when a card is played | `data/game/cardNotifications.ts`, `hooks/game/core/useGameEventParser.ts` |
| Passives: slots and data | `data/game/perks.ts`, `data/game/passiveCards.ts`, `hooks/game/players/useDisplayPerks.ts` |
| Types | `types/live-game.ts` |
| Gallery | `components/profile/information/gallery/*` |
| Icon guide | `data/ui/iconGuide.ts` |

**Play flow**

1. The player clicks a card (`useCardPlayability` has already marked whether it can be used).
2. Depending on `target`: **`opponent`** highlights valid rivals and clicking one calls `playTurn(card, rival)`; **`self` / `all` / `opponents` / `none`** shows "use"; **Cutback** picks rival and passive; **chaotic** first picks the sacrifice.
3. The `/action` response replaces local state; the `RoomStateUpdated` event with `card_action` notifies everyone.

Equipped passives show as three slots under the player and each rival (`useDisplayPerks`); in discard mode they can be marked for removal.

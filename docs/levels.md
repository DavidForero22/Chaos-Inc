🌐 **English** · [Español](levels.es.md)

[⬅️ Back to the README](../README.md)

# Levels and experience

This document explains how Chaos Resources players earn experience (XP), how it turns into a level, where it is shown and how to change the rules.

**Reference source code**

| Piece | File |
| --- | --- |
| XP rules and level formula (backend) | [`ExperienceService`](../backend/app/Services/Game/Engine/ExperienceService.php) |
| Granting XP at match end | [`GameFinalizationService::finalize`](../backend/app/Services/Game/Status/GameFinalizationService.php) |
| XP summary event | [`GameFinalized`](../backend/app/Events/GameFinalized.php) |
| Level formula (frontend copy) | [`frontend/src/utils/experience.ts`](../frontend/src/utils/experience.ts) |
| Summary types | [`frontend/src/types/xp.ts`](../frontend/src/types/xp.ts) |
| Storage | `users.total_xp` column ([migration](../backend/database/migrations/0001_01_01_000000_create_users_table.php)) |

---

## Table of contents

1. [Overview](#1-overview)
2. [How experience is earned](#2-how-experience-is-earned)
3. [The level curve](#3-the-level-curve)
4. [What happens at match end](#4-what-happens-at-match-end)
5. [Where the level is shown](#5-where-the-level-is-shown)
6. [The `ExperienceService` API](#6-the-experienceservice-api)
7. [Guide: changing the system](#7-guide-changing-the-system)

---

## 1. Overview

<p align="center">
  <img src="assets/leaderboard.png" alt="Experience leaderboard" width="820">
</p>

- Each registered user has a **total accumulated XP** (`users.total_xp`). It is the only thing stored.
- **The level is not stored: it is computed** from `total_xp` whenever needed, with a deterministic formula. Changing the formula instantly changes everyone's level, without migrations.
- The **maximum level is 50**. Beyond it XP keeps adding up but the level does not rise.
- Only **registered users** earn XP. Guests get nothing: their end screen invites them to create an account.
- XP is granted **only when a match ends with a result** (not on cancelled matches).
- With [bots at the table](#experience-with-bots) you earn less: the more people, the more experience.

```mermaid
flowchart LR
    G["Match ends<br/>with a winner"] --> P["ExperienceService.<br/>processPlayer"]
    P --> DB[("users.total_xp<br/>+= XP earned")]
    P --> EV["GameFinalized<br/>(private channel users.id)"]
    EV --> UI["End screen:<br/>breakdown and level bar"]
    DB --> LVL["levelFromXp(total_xp)<br/>computed on read"]
    LVL --> VIEW["Profile, friends,<br/>leaderboard, rooms"]
```

---

## 2. How experience is earned

A match's XP has **three parts** (constants in `ExperienceService`):

| Item | Constant | XP | Condition |
| --- | --- | :-: | --- |
| **Win** | `XP_WIN` | **100** | The player is on the winning side. |
| **Loss** | `XP_LOSS` | **30** | The player is on the losing side (even if eliminated). |
| **Elimination** | `XP_ELIMINATION` | **+20** each | Per player eliminated. |
| **MVP** | `XP_MVP` | **+15** | Player who **dealt the most damage**. |

```text
Total XP = (100 if win, 30 if loss) + 20 × eliminations + (15 if MVP)
```

**Examples**

| Situation | Calculation | XP |
| --- | --- | :-: |
| Wins with no eliminations, not MVP | 100 | 100 |
| Loses doing nothing notable | 30 | 30 |
| Wins with 2 eliminations | 100 + 40 | 140 |
| Wins, 1 elimination and MVP | 100 + 20 + 15 | 135 |
| Loses but is MVP with 1 elimination | 30 + 20 + 15 | 65 |

### Experience with bots

What counts is **how many people** are at the table, not how many bots (`SHARE_BY_PEOPLE`):

| People | Share | Win | Loss | Elimination | MVP |
| :-: | :-: | :-: | :-: | :-: | :-: |
| 1 | 30% | 30 | 9 | +6 | +5 |
| 2 | 65% | 65 | 20 | +13 | +10 |
| 3 or more | 100% | 100 | 30 | +20 | +15 |

- Each item is rounded on its own, so the breakdown adds up to the total.
- **Guests count as people**, even though they save no XP themselves.
- Someone who leaves mid-match still counts: the share is that of the table that started.
- The waiting room shows the share (`xp_share`) and the final payslip repeats it when it is not 100%.
- There is no daily limit.

### Coins

Every match also pays coins (`users.coins`), following [`CoinService`](../backend/app/Services/Game/Engine/CoinService.php). They cannot be bought with money.

| Concept | Coins |
| --- | :-: |
| Finishing the match | 40 |
| Winning it | +40 |
| Each **rival** eliminated (your own side does not pay) | +10 |
| MVP | +10 |
| First match, once only | 100 |
| Each new achievement, once only | 40 |
| Each new rank, once only | 150 |

- What the match pays gets the same people share as experience. One-off payments do not.
- **Half day:** a match shorter than 5 minutes pays half.
- One-off payments are recorded in `coin_payments`, so they are never paid twice, even if experience is reset. Whatever was earned before coins existed is recorded there with zero.
- The summary arrives in `coin_summary`, next to `xp_summary`.

**Who is MVP.** `resolveMvp` picks the player with the highest `damage_dealt`; on a **tie**, more eliminations wins, then less damage received. If **nobody dealt damage**, there is no MVP.

**Who gets no XP**

- **Bots**.
- **Guests** (the summary is computed but neither saved nor sent).
- Players who **left while alive** before the end.
- Everyone, if the match is **cancelled** or nobody is connected when it ends (with bots at the table it is saved anyway).

---

## 3. The level curve

The cost of each step grows with the level following a power law:

```text
Cost of going from level N to N+1  =  round( 50 × N^1.5 )
```

with `LEVEL_BASE = 50`, `LEVEL_EXPONENT = 1.5` and `MAX_LEVEL = 50`.

A user's level is the highest `N` such that the sum of the previous steps does not exceed their total XP:

```text
level = 1
while level < 50 and (accumulated + cost(level)) <= total_xp:
    accumulated += cost(level)
    level += 1
```

### Reference table

| Level | XP of previous step | Total XP to reach it | Approx. wins (100 XP) | Approx. wins (135 XP) |
| :-: | :-: | :-: | :-: | :-: |
| 2 | 50 | 50 | 1 | 1 |
| 3 | 141 | 191 | 2 | 2 |
| 4 | 260 | 451 | 5 | 4 |
| 5 | 400 | 851 | 9 | 7 |
| 10 | 1,350 | 5,552 | 56 | 42 |
| 15 | 2,619 | 15,998 | 160 | 119 |
| 20 | 4,141 | 33,567 | 336 | 249 |
| 25 | 5,879 | 59,404 | 595 | 441 |
| 30 | 7,808 | 94,514 | 946 | 701 |
| 40 | 12,178 | 196,099 | 1,961 | 1,453 |
| **50** | 17,150 | **344,756** | 3,448 | 2,554 |

Early levels come quickly (level 5 in about 7–9 wins) and the last ones demand huge dedication.

### Progress within a level

For progress bars, `totalXpForLevel` gives the accumulated XP at the start of each level:

```text
XP in current level  = total_xp − totalXpForLevel(level)
XP cost of the level = totalXpForLevel(level + 1) − totalXpForLevel(level)
percentage           = XP in current level / XP cost of the level
```

At level 50 the frontend shows a full bar and the maximum level text.

### Ranks

The frontend gives a **rank** label by level (`getRankLabel`):

| Level | Rank |
| --- | --- |
| 1 – 5 | Principiante (beginner) |
| 6 – 10 | Eventual (temporary) |
| 11 – 15 | Eficiente (efficient) |
| 16 – 20 | Competente (competent) |
| 21 – 25 | Solvente (dependable) |
| 26 – 30 | Influyente (influential) |
| 31 – 35 | Imponente (imposing) |
| 36 – 40 | Imprescindible (indispensable) |
| 41 – 45 | Intocable (untouchable) |
| 46 – 50 | Prejubilable (ready for early retirement) |

In the profile, the level plate changes material every 10 levels: cardboard, plastic, wood, steel and marble.

### Level frames

Every new rank unlocks a photo frame, and level 50 the last one. The polaroid is the only one you start with. The list that rules is `BY_LEVEL`, in [`CharacterLook`](../backend/app/Support/CharacterLook.php); `LEVELS`, in [`pieces.ts`](../frontend/src/components/character/pieces.ts), repeats it to draw the padlocks. In the editor they have a teal background (achievement ones are purple) and do not count for `ach_three_pieces`.

| Level | Rank | Frame |
| --- | --- | --- |
| 6 | Eventual | Fragile |
| 11 | Eficiente | Giant paper clip |
| 16 | Competente | Borrowed stationery |
| 21 | Solvente | Wad of cash |
| 26 | Influyente | Ring light |
| 31 | Imponente | Head office |
| 36 | Imprescindible | Do not unplug |
| 41 | Intocable | Safe |
| 46 | Prejubilable | Golden parachute |
| 50 | Prejubilable | Founder’s portrait |

The drawings are in [`frames.ts`](../frontend/src/components/character/frames.ts), in two versions: full, and simplified for lists. [`Photo`](../frontend/src/components/character/Photo.tsx) puts them in the profile, leaderboard, friends, invitations, inbox, rival sheet, match result and payslip.

### Coin pieces

They are bought with [coins](#coins) and kept for good. The list and the prices are `COINS`, in [`CharacterLook`](../backend/app/Support/CharacterLook.php); the one in `pieces.ts` repeats them to draw them. The server sells them through `POST /me/purchases` ([`ShopService`](../backend/app/Services/ShopService.php)) and the shop is [`ShopWindow`](../frontend/src/components/shop/ShopWindow.tsx), opened from the profile and from the character editor. Guests cannot buy.

The machine delivers in three ways ([`vending.ts`](../frontend/src/components/shop/vending.ts)): normally the piece just drops; one purchase in twelve gets stuck and the machine has to be hit, and the 1,200-coin pieces and the one that completes the shop are celebrated with lights, confetti and music. Buying everything grants `ach_whole_shop` and the suit of banknotes.

| Price | Which |
| :-: | --- |
| 150 | Company polo, Rolled-up sleeves, Sticky-note eyes, Cucumber slices |
| 400 | Argyle tank top, Padded gilet, Blazer and polo neck, Video-call beach, Cubicle with kitten |
| 700 | Double-breasted suit, Dinner jacket, Virtual reality, Unfinished green screen, Server room |
| 1,200 | Fur coat, Dressing gown and slippers |

---

## 4. What happens at match end

Inside `GameFinalizationService::finalize`, for each player who did not leave:

```mermaid
sequenceDiagram
    participant F as GameFinalizationService
    participant X as ExperienceService
    participant DB as MySQL
    participant WS as Reverb
    participant C as Player's client

    F->>X: resolveMvp(playersData)
    loop each player
        F->>X: processPlayer(player, mvpId, share)
        X->>X: base, eliminations and MVP
        alt registered user
            X->>DB: UPDATE users SET total_xp = total_xp + XP
            X->>DB: read the new total_xp
        end
        X-->>F: XP summary
        F->>WS: GameFinalized (registered only), private channel users.{id}
    end
    WS-->>C: xp_summary
    C->>C: shows breakdown and level bar
```

- The addition uses **`increment`** directly in SQL to avoid race conditions if the same user finished two matches at once.
- The level **after** earning XP is computed from the new `total_xp`.
- `GameFinalized` is sent **only to registered users**, on their private channel `users.{id}`.

<p align="center">
  <img src="assets/game-over.png" alt="Experience breakdown at match end" width="820">
</p>

### Summary shape (`xp_summary`)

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

| Field | Meaning |
| --- | --- |
| `breakdown.base` | XP for winning (100) or losing (30). |
| `breakdown.eliminations` | Number of eliminations and the XP they give. |
| `breakdown.mvp` | 15 if MVP, otherwise 0. |
| `total_earned` | Sum of the above. |
| `share` | Percentage applied, based on the people at the table. The amounts already include it. |
| `account` | Account state **after** adding. `null` for guests. |
| `account.xp_current` | XP accumulated in the current level. |
| `account.xp_needed` | Total cost of the current level (to draw the bar). |

---

## 5. Where the level is shown

| Place | How the level is obtained |
| --- | --- |
| **Profile** (own and public): "Level N — Rank" and progress bar | Frontend: `getLevelProgress(totalXp)` in `ProfileHeader`. |
| **Friend list** | Frontend: `levelFromXp(friend.totalXp)`. The friends API returns `totalXp`. |
| **Leaderboard (top 10)** | Backend: `LeaderBoardResource` returns `total_xp` and `level`. Sorted by `total_xp`, guests ignored. |
| **Waiting room** | Backend: `RoomService::getRoom` computes each registered player's level (guests are level 1). |
| **Match end** breakdown and bar | Backend: comes in `xp_summary.account` via `GameFinalized`. |
| **Admin panel** | The user edit modal can **reset XP to 0** (`resetXp`). |

Any level coming from the server uses the same formula as the frontend because **the formula is duplicated**.

---

## 6. The `ExperienceService` API

The level methods are **static** so they can be used anywhere (resources, other services).

| Method | Description |
| --- | --- |
| `static xpRequiredForLevel(int $level): int` | Cost of the step from `N` to `N+1`: `round(50 × N^1.5)`. |
| `static levelFromXp(int $totalXp): int` | Level for a total XP (max 50). |
| `static totalXpForLevel(int $level): int` | Accumulated XP needed to **be** at that level. |
| `resolveMvp(array $playersData): ?string` | ID of the top damage dealer, or `null`. |
| `static shareFor(int $people): int` | XP percentage with that many people at the table. |
| `processPlayer(array $player, ?string $mvpPlayerId, int $share = 100): array` | Computes a player's XP, saves it unless guest, and returns the summary. |

```php
use App\Services\Game\Engine\ExperienceService;

$level = ExperienceService::levelFromXp($user->total_xp);
```

The frontend keeps a **TypeScript copy** of the formula in [`utils/experience.ts`](../frontend/src/utils/experience.ts), used by the profile and friend list without asking the server.

---

## 7. Guide: changing the system

### 7.1 Changing how much XP is granted

Edit the constants in [`ExperienceService`](../backend/app/Services/Game/Engine/ExperienceService.php) (`XP_WIN`, `XP_LOSS`, `XP_ELIMINATION`, `XP_MVP`). Only **future** matches are affected. The frontend needs no changes: the breakdown comes from the server.

The share with bots is in `SHARE_BY_PEOPLE`. If you change the single-person one, also change `SOLO_XP_SHARE` in [`utils/experience.ts`](../frontend/src/utils/experience.ts), which is what the "Jugar contra bots" window announces.

### 7.2 Changing the curve or the maximum level

**Both copies must change together**, or server and client will disagree.

| What | Backend | Frontend |
| --- | --- | --- |
| `LEVEL_BASE`, `LEVEL_EXPONENT`, `MAX_LEVEL` | `ExperienceService.php` | `utils/experience.ts` |
| Step formula | `xpRequiredForLevel` | `xpRequiredForLevel` |

Consequences:

- **Everyone's level changes instantly** (always recomputed from `total_xp`).
- If you change `MAX_LEVEL`, review the ranks (`getRankLabel`) and the maximum level texts.
- The loops in `levelFromXp` and `totalXpForLevel` are linear in the number of levels: irrelevant at 50, but they run for every leaderboard row.

### 7.3 Adding a new XP source

For example, "+10 XP for healing 5 points or more":

1. A new **constant** in `ExperienceService` (e.g. `XP_HEALER = 10`).
2. In **`processPlayer`**, compute it from the player data (`$player['healing_done']`, …) and add it to `$xpTotal`. If the data does not exist in `$playersData`, add it as explained in [`achievements.md`](achievements.md#82-needing-new-data).
3. **Add it to the summary** in `buildSummary` (`breakdown`).
4. **Frontend:** extend `XpBreakdown` in `types/xp.ts` and show it as another line in [`Payslip.tsx`](../frontend/src/components/game/overlays/game-over/Payslip.tsx).

### 7.4 Changing the ranks

The ranges are defined in `getRankLabel` ([`utils/experience.ts`](../frontend/src/utils/experience.ts)), used by the profile and the end-of-match screen. The names are in `frontend/src/locales/es/common.json` (`experience`).

### 7.5 Resetting a user's XP

From the admin panel (edit user → reset XP), which calls `PUT /users/{user}` with `resetXp`. There is no interface to set an arbitrary value.

### 7.6 Testing

To check levels without playing hundreds of matches:

```bash
php artisan tinker
>>> use App\Services\Game\Engine\ExperienceService;
>>> ExperienceService::levelFromXp(5552);        // 10
>>> ExperienceService::totalXpForLevel(50);      // 344756
>>> App\Models\User::find(1)->update(['total_xp' => 5552]);
```

To see the real breakdown, play a match in a **debug room** and force a win (`room_actions.force_win`): the full finalisation runs.

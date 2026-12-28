🌐 **English** · [Español](rooms.es.md)

[⬅️ Back to the README](../README.md)

# Rooms and matches

This document explains how Chaos Resources **rooms** work, from creation until the match ends and its data is cleaned up: room lifecycle, player identity, disconnections and reconnections, and the turn and reaction engine.

**Reference source code**

| Piece | File |
| --- | --- |
| Rooms (join, leave, kick, disconnect) | [`LiveRoomController`](../backend/app/Http/Controllers/Lobby/LiveRoomController.php) → [`LiveRoomService`](../backend/app/Services/Lobby/LiveRoomService.php) |
| Match (start, sync, play) | [`LiveGameController`](../backend/app/Http/Controllers/Lobby/LiveGameController.php) → [`LiveGameService`](../backend/app/Services/Game/LiveGameService.php) and `Services/Game/` |
| Create, list and edit rooms | [`Admin/RoomController`](../backend/app/Http/Controllers/Admin/RoomController.php) → [`Admin/RoomService`](../backend/app/Services/Admin/RoomService.php) |
| Routes | [`routes/api.php`](../backend/routes/api.php), [`routes/channels.php`](../backend/routes/channels.php) |

---

## Table of contents

1. [Overview](#1-overview)
2. [Key concepts](#2-key-concepts)
3. [Endpoint reference](#3-endpoint-reference)
4. [Room lifecycle](#4-room-lifecycle)
5. [Disconnections and reconnection](#5-disconnections-and-reconnection)
6. [The match in progress](#6-the-match-in-progress)
7. [Match end](#7-match-end)
8. [Real-time events and channels](#8-real-time-events-and-channels)
9. [Redis keys](#9-redis-keys)
10. [Error codes](#10-error-codes)
11. [The client side](#11-the-client-side)
12. [Matches against bots](#12-matches-against-bots)

---

## 1. Overview

A **room** is a table for 3 to 6 players. It goes through two states:

<p align="center">
  <img src="assets/waiting-room.png" alt="Waiting room" width="820">
</p>

```mermaid
stateDiagram-v2
    [*] --> waiting: POST /rooms
    waiting --> in_game: start - leader only, 3+ players
    waiting --> [*]: room empties
    in_game --> [*]: match end, cleanup after 10 s
    in_game --> [*]: nobody alive and connected
```

**Design principles**

- **Redis is the source of truth.** Rooms and matches are ephemeral (24 h). Only a finished match leaves a summary in MySQL.
- **The server is authoritative.** The client sends the *intention*; the server validates and decides. After each change an event is broadcast and clients request their view.
- **Time is handled by queued jobs.** Turns, reaction windows, disconnections and cleanup are delayed jobs carrying a **unique token**: if state changed meanwhile, they are ignored.

```mermaid
flowchart LR
    C["React client"] -- "REST (actions)" --> A["Controllers"]
    A --> S["Services"]
    S -- "read / write" --> R[("Redis")]
    S -- "event()" --> W["Reverb"]
    S -- "dispatch()" --> Q["Job queue"]
    Q --> S
    W -- "RoomStateUpdated" --> C
    C -- "POST /sync" --> A
```

---

## 2. Key concepts

### Player identity

A player's ID in a room (`playerId`) is their **numeric user ID** in MySQL. That includes **guests**: real users flagged `is_guest`, created by `POST /guest-login`. Guests can join and play but **cannot create or edit rooms**.

### Game token (`game_token`)

Besides the session cookie, each player receives a **`game_token`** (UUID) on creating or joining that identifies them *inside that room*.

- Stored as `room:{id}:token:{uuid}` → `playerId`, 24 h.
- Sent in the **`X-Game-Token`** header (added by the Axios interceptor).
- Match endpoints resolve the player **only** from this token; otherwise `401`.
- Every `join` **regenerates** it ([`TokenService`](../backend/app/Services/Auth/TokenService.php)).
- `/leave` and `/start` also accept it in the query or body, or fall back to the session, which allows `navigator.sendBeacon` when the tab closes.

### Other concepts

| Concept | Description |
| --- | --- |
| **`roomId`** | 6 uppercase alphanumeric characters (e.g. `AB12CD`). |
| **Leader (`owner_id`)** | Creator. Can edit, kick and start. If they leave the lobby, a random player takes over. |
| **Debug room (`is_debug`)** | Only admins create and use it. Enables `POST /rooms/{id}/debug`, reveals roles and turns on detailed logging. |
| **One room per player** | `player:{playerId}:room` points to the current room (`ALREADY_IN_ANOTHER_ROOM`). |
| **`active_rooms`** | Redis set of existing rooms; what `GET /rooms` lists. |

---

## 3. Endpoint reference

Prefix `/api/v1`. These routes are under the `game-actions` limiter (60 requests/minute per user, plus a separate 90 for `/sync`, and 600 per IP), except the two public reads and deletion, which use `api` (50/minute).

### Rooms

| Method and route | Access | Description |
| --- | --- | --- |
| `GET /rooms` | Public | Lists active rooms (without password). |
| `GET /rooms/{id}` | Public | Room detail with players (name, character, level). |
| `POST /rooms` | Registered user | Creates a room. `201` with data and the leader's `game_token`. |
| `PUT /rooms/{id}` | Leader or admin | Edits a waiting room. |
| `DELETE /rooms/{id}` | Admin | Deletes the room and all its keys. |
| `POST /rooms/{id}/join` | Authenticated | Joins (or reconnects). Returns `game_token`. |
| `POST /rooms/{id}/leave` | Authenticated | Leaves. |
| `POST /rooms/{id}/kick` | Leader | Kicks a player. |
| `POST /rooms/{id}/bots` | Leader | Seats a [bot](#bots-in-a-normal-room) before starting. |
| `DELETE /rooms/{id}/bots/{bot}` | Leader | Removes that bot. |
| `GET /rooms/{id}/invites` | Room members | Unanswered [invites](#48-inviting-friends). |
| `GET /rooms/{id}/invites/friends` | Room members | Your friends to invite: `?search=` and `?page=`, 20 at a time, online first. |
| `POST /rooms/{id}/invites/{user}` | Leader, or anyone if `can_invite` | Invites a friend. |
| `DELETE /rooms/{id}/invites/{user}` | Sender or leader | Withdraws the invite. |
| `GET /me/inbox` | Authenticated | The inbox: invites and friend requests (latest 20 plus the total). |
| `POST /me/invites/{id}/decline` | Authenticated | Answers "Not now" to that room's invite. |
| `POST /rooms/{id}/report-disconnect` | Authenticated | A client reports another player disconnected. |
| `POST /solo` | Authenticated (guests too) | Starts a [match against bots](#12-matches-against-bots). |
| `POST /rooms/{id}/pace` | `game_token` | Against bots: begin, speed up or finish. |

### Match

They require `X-Game-Token` (except `start`, which also accepts the session).

| Method and route | Body | Description |
| --- | --- | --- |
| `POST /rooms/{id}/start` | — | Starts the match (leader only). |
| `POST /rooms/{id}/sync` | — | This player's view of the state. |
| `POST /rooms/{id}/action` | `card_id`, `target_id`, `perk_key?`, `sacrifice_card_id?` | Plays a card. |
| `POST /rooms/{id}/end-turn` | — | Ends the turn. |
| `POST /rooms/{id}/react` | `reaction` (`dodge` \| `accept`), `card_id?` | Answers a single attack. |
| `POST /rooms/{id}/react-multi` | `reaction`, `card_id?` | Answers a mass attack. |
| `POST /rooms/{id}/react-discard` | `card_id` | Resolves a sabotage. |
| `POST /rooms/{id}/discard` | `card_ids[]` | Discards (hand limit). |
| `POST /rooms/{id}/discard-perks` | `perk_ids[]` | Discards equipped passives. |
| `POST /rooms/{id}/luck-challenge` | `color` | Answers the luck challenge. |
| `POST /rooms/{id}/debug` | See `DebugRequest` | Debug rooms and admins only. |

Match routes (except `debug`) answer with the same format as `/sync`:

```json
{
  "me":   { "id": "12", "role": "union", "stress": 1, "max_stress": 4, "cards": [ … ], "max_hand_size": 4,
            "conditions": { … }, "perks": { … }, "turn_limits": { … }, "combat_state": { … },
            "luck_challenge": null },
  "game": { "current_turn": "7", "opponents": [ … ], "round_number": 2, "deck_count": 61,
            "turn_expires_at": 1767000000, "turn_remaining": 41, "game_over": false, … }
}
```

---

## 4. Room lifecycle

### 4.1 Creating a room

`POST /rooms` ([`RoomService::createRoom`](../backend/app/Services/Admin/RoomService.php))

| Field | Rule |
| --- | --- |
| `name` | Required, 3–50 characters. |
| `max_players` | Required, 3 to 6. |
| `is_private` | Required, boolean. |
| `password` | Required if private, 8–128 characters. Stored hashed. |
| `turn_timeout` | Required, 60–120 seconds. |
| `is_debug` | Optional; admins only. |
| `can_invite` | Optional boolean (default yes): whether anyone can [invite their friends](#48-inviting-friends) or only the leader. |

1. **Guests cannot create rooms** (`403`). They can play [against bots](#12-matches-against-bots).
2. Already in a room → refused (`400`).
3. A `roomId` and a `game_token` are generated.
4. `info`, `state` (`waiting`), the player set, the leader's record and token are written to Redis (24 h), and the room joins `active_rooms`.
5. `RoomListUpdated` and `RoomStateUpdated` are broadcast.

### 4.2 Listing and reading

`GET /rooms` walks `active_rooms` using Redis pipelines (a fixed number of round trips) and strips passwords. `GET /rooms/{id}` adds the character (`look`) and **level** per player. Unknown `roomId` → `404 ROOM_NOT_FOUND`.

### 4.3 Editing a room

`PUT /rooms/{id}`: **leader** or **admin**, only while `waiting`. `max_players` cannot be below the current count. A private room can keep its password with `keep_password: true`.

### 4.4 Joining a room

`POST /rooms/{id}/join` — optional `{ "password": "…" }`.

```mermaid
sequenceDiagram
    participant C as Client
    participant API as LiveRoomController
    participant S as LiveRoomService
    participant R as Redis
    participant WS as Reverb

    C->>API: POST /rooms/{id}/join
    API->>S: joinRoom(roomId, userId, username, password)
    S->>R: player:{id}:room, in another room?
    S->>R: does room:{id}:info exist?
    alt new player
        S->>S: validate state, password and capacity
        S->>R: add to players, save record and player:{id}:room
        S->>WS: RoomListUpdated + RoomStateUpdated
    else already a member, match running
        S->>S: ReconnectionService.handleReconnection
    end
    S->>R: new game_token (invalidates previous ones)
    S-->>C: { message, room_id, player_id, game_token }
```

Checks, in order:

| Condition | Error | HTTP |
| --- | --- | :---: |
| Already in another room | `ALREADY_IN_ANOTHER_ROOM` | 400 |
| Room does not exist | `ROOM_NOT_FOUND` | 404 |
| Registered in another room of `active_rooms` | `ALREADY_IN_ANOTHER_ROOM` | 403 |
| Match already started (new player) | `GAME_ALREADY_STARTED` | 403 |
| Private without password | `PASSWORD_REQUIRED` | 403 |
| Wrong password | `INCORRECT_PASSWORD` | 403 |
| Room full of people (a bot [gives up its seat](#bots-in-a-normal-room)) | `ROOM_FULL` | 409 |

**Joining is idempotent**: a member calling `join` again only renews the token (or reconnects).

<p align="center">
  <img src="assets/join-room.gif" alt="Creating a room and players joining" width="820">
</p>

### 4.5 Leaving a room

`POST /rooms/{id}/leave`.

| State | What happens |
| --- | --- |
| `waiting` | **Immediate exit**: player and token removed. Empty room is destroyed. If the leader left, a random player takes over. |
| `in_game` | **The player is not removed**: a pending disconnection is recorded and `ProcessDisconnectionJob` scheduled in 4 s (see [section 5](#5-disconnections-and-reconnection)). |

Unknown room → `404`; not a member → `409 NOT_IN_ROOM`.

### 4.6 Kicking a player

`POST /rooms/{id}/kick` — `{ "player_to_kick_id": 12 }`.

1. The `game_token` must belong to the authenticated user (`403`).
2. Must be leader (`NOT_LEADER`), match not started (`GAME_ALREADY_STARTED`), not kicking yourself (`CANNOT_KICK_SELF`), target in the room (`NOT_IN_ROOM`).
3. Player, `player:{id}:room` and token are removed.
4. `RoomStateUpdated` carries `kicked_player_id`; that client shows a notice and returns to `/rooms`.

### 4.7 Deleting a room (admin)

`DELETE /rooms/{id}`: clears every member's `player:{id}:room`, deletes all `room:{id}*` keys, removes it from `active_rooms` and broadcasts `RoomListUpdated`.

### 4.8 Inviting friends

[`RoomInviteService`](../backend/app/Services/Lobby/RoomInviteService.php). An empty chair lets you invite people from your friend list; guests have no friends and use the link.

- An invite lets you **join without the password**. Joining spends it.
- People in another room or in a match cannot be invited. People who are offline can: it waits in their inbox.
- It stops working when the room starts or closes, and when its sender leaves or is kicked.
- Up to 20 unanswered per room. The same person must wait 30 s to invite someone again, or 2 min after a "no".
- The sender is told when someone answers "Not now".

On the web, each alert shows as a **card** with a sound (`invite` or `friendRequest`, which also play under "Alerts only") and stays in the menu **inbox**. Several cards queue up. None appear during a match: they show once it ends.

---

## 5. Disconnections and reconnection

The system must tell a **real disconnection** from a page refresh or a short drop. It combines WebSocket **presence**, a **report from other clients** and a **grace period** confirmed by a job.

### 5.1 Detection

```mermaid
sequenceDiagram
    participant A as Another player's client
    participant API as report-disconnect
    participant R as Redis
    participant WS as Reverb
    participant Q as ProcessDisconnectionJob

    Note over A: presence channel emits "leaving"
    A->>API: POST /rooms/{id}/report-disconnect
    API->>R: room:{id}:disconnecting:{pid} exists?
    API->>WS: is {pid} still in presence-room.{id}?
    alt still connected
        API-->>A: ignored / player_still_connected
    else gone
        API->>R: SETNX disconnecting:{pid} (10 s)
        API->>Q: dispatch with 4 s delay
        API-->>A: pending_grace_period
    end
    Q->>WS: checks presence again
    alt back (refresh)
        Q->>R: remove the lock, do nothing
    else real disconnection
        Q->>Q: lobby: leave room, match: processInGameDisconnection
    end
```

- Any connected client that sees a player leave calls **`report-disconnect`**; a **`SETNX` lock** ensures it is processed once.
- The server **does not trust the report**: it asks Reverb who is really on the presence channel.
- It waits **4 seconds** and checks again, so a refresh does not count.
- Leaving voluntarily mid-match (`/leave`) goes through the same job.

### 5.2 Disconnection in the waiting room

The job runs `leaveRoom` as in [4.5](#45-leaving-a-room).

### 5.3 Disconnection during a match

`DisconnectionService::processInGameDisconnection` marks the player `is_online = 0`. Then:

1. **Nobody alive and connected, or only bots** → room destroyed. If a registered player had already been eliminated, the bots finish the match first so the result is saved.
2. **Match already over** → nothing else.
3. **Already eliminated player** → only logged.
4. **It was the Boss** → [5.4](#54-inheriting-the-boss-position).
5. Checks whether it triggers a **win condition** ([section 7](#7-match-end)).
6. If it was their turn, the hand is **trimmed** and the **turn advances**.
7. A `RoomStateUpdated` announces it.

Disconnected players are **skipped** and do not count for table distance.

### 5.4 Inheriting the Boss position

A **10 s grace window** opens and the turn clock stops:

```mermaid
flowchart TD
    A["Boss disconnects"] --> B["boss_grace_period (10 s), clock stopped"]
    B -->|"returns in time"| R["Grace cancelled, keeps the position"]
    B -->|"expires (InheritBossRoleJob)"| C{"Living, connected<br/>players?"}
    C -->|"1 or fewer"| V["Check abandonment victory"]
    C -->|"2 or more"| D{"Candidate?"}
    D -->|"Secretary"| S["Secretary = acting boss"]
    D -->|"else Intern"| I["Intern = acting boss"]
    D -->|"none"| N{"Round >= 2?"}
    N -->|"yes"| U["Union wins"]
    N -->|"no"| X["Match cancelled"]
```

- **Priority:** Secretary → Intern. The **acting boss** counts as Boss for victory and the stress limit (5).
- If the acting boss also disconnects, another 10 s grace opens.
- `TurnService::resumeTurnTimer` then restores the clock.

### 5.5 Reconnection

Returning to a running match is just calling `join` again. [`ReconnectionService`](../backend/app/Services/Game/Status/ReconnectionService.php):

| Situation | Result |
| --- | --- |
| Back **within 3 s** | Silent, **no penalty**. |
| Back **later** | Logged and **penalised**: skips the next turn (`skip_next_turn`). |
| The **original Boss** returns | Inheritance graces cancelled, acting role removed. |
| The **acting boss** returns within their grace | Gets the role back. |
| The **Secretary** returns while the Boss is gone | Becomes acting boss, replacing the Intern. |
| Someone returns during the **ending grace** | The match continues. |
| Frozen clock | Restarted. |

### 5.6 Timing summary

| Value | Purpose |
| :---: | --- |
| **3 s** | Maximum to treat a reconnection as a refresh. |
| **4 s** | Wait before confirming a disconnection. |
| **10 s** | Boss grace; disconnection lock; room cleanup delay. |
| **12 s** | Grace before ending by abandonment. |
| **18 s** | Reaction window for attacks, sabotage and luck challenge. |
| **`turn_timeout` + 3 s** | Automatic turn skip (3 s latency margin). |
| **24 h** | Expiry of room keys and tokens. |

---

## 6. The match in progress

### 6.1 Starting

`POST /rooms/{id}/start` ([`LiveGameService::startGame`](../backend/app/Services/Game/LiveGameService.php)). Requires the **leader** and **3+ players**.

1. `status = in_game`, `round_number = 1`.
2. Players are **shuffled**: turn and seat order.
3. **Roles** assigned by player count ([README table](../README.md#the-game)).
4. The **deck** is built and shuffled from `config/game/cards.php` (94 base cards).
5. Per player: record, statistics, turn state, passives and **3 starting cards**. Registered users' discovered cards are loaded.
6. **The Boss starts** and draws 2.
7. `RoomListUpdated`, `RoomStateUpdated` and `GameStarted` are broadcast; clients navigate to `/game/{id}`.

### 6.2 Synchronisation: `/sync`

The only way to read match state, **from the player's point of view**.

| Block | Contents | Resource |
| --- | --- | --- |
| `me` | My role, stress, **hand**, limits, conditions, passives, combat state, luck colours. | `MyDataResource` |
| `game` | Current turn and time left, round, deck size, opponents, grace periods and pending attacks. | `GameDataResource` |

**Hidden information:** you only see the **number** of an opponent's cards, and their role stays `hidden` except the Boss's. Debug rooms reveal everything. Each `/sync` also runs `checkBossGracePeriod`, a lazy safety check.

### 6.3 Turns

**Playing a card:** `POST /rooms/{id}/action` ([`GameActionService::playAction`](../backend/app/Services/Game/Actions/GameActionService.php)): checks turn and no pending reaction, target and card, **validates** by card type, **applies the effect**, removes the card and broadcasts `RoomStateUpdated` with `card_action`.

| ID | Card | Effect |
| :-: | --- | --- |
| 1 | Attack | 1 stress to an opponent in range (1 per turn). |
| 2 | Tea | −1 own stress. |
| 3 | Dodge | Only as a **reaction**. |
| 4 | Steal | Random card from an opponent. |
| 5 | Shield *(passive)* | Blocks the next attack. |
| 6 | Laxative | Blocks a rival's turn: luck challenge (4 colours). |
| 7 | Surprise inspection | Mass attack. |
| 8 | Friday beers | −1 stress to everyone alive. |
| 9 | Sabotage | A rival discards a card. |
| 10 | Spyglass *(passive)* | +1 range. |
| 11 | Remote work *(passive)* | +1 distance. |
| 12 | Cutback | Removes an opponent's passive. |
| 13 | Bum bag *(passive)* | +1 hand limit. |
| 14 | Luck *(passive)* | 50% extra card at turn start. |
| 15 | Crazy monkeys *(chaotic)* | Steals from all. Needs a sacrifice. |
| 16 | Potato launcher *(chaotic)* | Unlimited basic attacks at distance 1. Needs a sacrifice. |
| 17 | Resurrection *(chaotic)* | Revives a player. Needs a sacrifice. |

**Distance and range** ([`CombatService`](../backend/app/Services/Game/Engine/CombatService.php)): round table, only **living, connected** players count. Shortest seat distance plus the target's *Remote work*; range is `1 + Spyglass`.

**Ending the turn:** refused if it is not your turn, the match is about to end, a reaction is pending or your hand exceeds the limit.

**Hand limit:** `max(1, (max_stress + 1) − current_stress) + bum bag`. Discarding the whole hand ends the turn.

**Advancing** ([`TurnService::advanceTurn`](../backend/app/Services/Game/Engine/TurnService.php)): a 3 s lock prevents double advance; goes to the next living, connected player (skipping penalised ones); `round_number` rises each full circle; the player draws 2 (3 with *Luck*); a **blocked** player gets the luck challenge; `AutoEndTurnJob` is scheduled for `turn_timeout + 3 s`.

**Timeout:** the job checks it is still the same turn, drops pending attack and sabotage, trims the hand, advances and announces it. During a disconnection grace it reschedules every 5 s (max 6 times).

### 6.4 Reactions

Some cards open an **18 s reaction window**: the turn clock stops, the remaining time is saved and the turn ID changes to invalidate the original job. On resolution the remaining time returns (at least 10 s if 3 or less were left).

<p align="center">
  <img src="assets/gameplay.gif" alt="Attack and the target's reaction" width="820">
</p>

```mermaid
sequenceDiagram
    participant ATK as Attacker
    participant API as Server
    participant OBJ as Target
    participant Q as Queue

    ATK->>API: POST /action (Attack)
    alt target has a Shield
        API->>API: shield breaks, no damage
    else target holds a Dodge
        API->>API: pending_attack + turn paused
        API->>Q: ResolveSingleAttackJob (18 s)
        API-->>OBJ: RoomStateUpdated
        alt reacts in time
            OBJ->>API: POST /react (dodge or accept)
        else no reaction
            Q->>API: automatic damage
        end
    else no defence
        API->>API: damage applies
    end
```

| Action | Trigger | Target's reaction | If no answer |
| --- | --- | --- | --- |
| **Single attack** | Target has a Dodge and no Shield | `POST /react` | Damage applied. |
| **Mass attack** | Every living, connected opponent; shields break, dodgers decide, the rest take damage | `POST /react-multi` | Non-responders take damage. |
| **Sabotage** | Always | `POST /react-discard` | A random card is discarded. |
| **Block** | When the blocked player's turn arrives | `POST /luck-challenge` | Turn skipped. |

Damage always goes through `CombatService::applyDamageAndCheck`: +1 stress and, at the maximum, **elimination** and victory check.

### 6.5 Luck challenge

The server secretly picks one of four colours (`red`, `blue`, `green`, `yellow`). The client receives them shuffled and answers with `POST /luck-challenge`. **Right:** plays normally. **Wrong or timeout:** loses the turn.

### 6.6 Debug rooms

`POST /rooms/{id}/debug` is protected by `IsAdmin` and `IsDebugRoom` (see [`DebugService`](../backend/app/Services/Game/DebugService.php)).

- `changes`: list of changes applied together and in order. Each has a `player_id` (any player in the room) plus `set_stress`, `set_is_dead`, `add_cards` (catalogue ids) or `remove_cards` (ids of specific cards in the hand).
- `room_actions.force_win`: ends the match (`boss`, `intern`, `union` or `cancelled`).

The response returns the ids of the cards each change created (`results[].added_cards`), which the panel uses to undo them, and the updated table in `game_state`.

---

## 7. Match end

### 7.1 Win conditions

Checked after every elimination and disconnection. The **acting boss counts as Boss**; dead or disconnected players do not count.

| Winner | Condition (living, connected) |
| --- | --- |
| **Union** | No Boss (nor acting boss) and at least one Unionist. |
| **Intern** | No Boss, no Unionists, the Intern remains. |
| **Boss** (and Secretary) | The Boss remains and no Intern or Unionists are left. The Secretary may still be alive. |

### 7.2 Victory by abandonment

1. `checkDisconnectionVictory` opens a **12 s ending grace**; the clock stops and clients are warned.
2. If someone returns, it is cancelled.
3. Otherwise `CheckVictoryJob` closes the match.

It only **counts** from **round 3**; earlier it is **cancelled**. With no possible Boss heir, the Union wins from round 2.

### 7.3 Finalisation (`GameFinalizationService::finalize`)

1. If **nobody is connected**, nothing is saved and the room is cleaned. Not checked with bots at the table.
2. Result and statistics for each player **who did not leave**. Winners: Boss → {Boss, Secretary}; Union → {Unionists}; Intern → {Intern}.
3. The **MVP** is chosen and end-of-match **achievements** evaluated.
4. Saved to MySQL (`games`, `game_user`, `game_card_usage`) in a transaction, even if all were guests.
5. Registered users get **XP**, discovered cards are saved and `GameFinalized` is sent.
6. A last `RoomStateUpdated` carries the achievements and `CleanupRoomJob` runs in 10 s.

A **cancelled** match is saved with `winner_role = canceled`.

### 7.4 Cleanup

`CleanupRoomJob` (with a token) calls `destroyRoom`: deletes `player:{id}:room`, **all** `room:{id}*` keys, removes the room and broadcasts `RoomListUpdated`.

---

## 8. Real-time events and channels

| Channel | Type | Authorisation | Event | When |
| --- | --- | --- | --- | --- |
| `lobby` | Public | None | `RoomListUpdated` | Rooms or their players change; a match starts. |
| `room.{roomId}` | **Presence** | Any authenticated user | `RoomStateUpdated` | Any state change. |
| `room.{roomId}` | Presence | — | `GameStarted` | Match start. |
| `users.{id}` | Private | That user only | `GameFinalized` | Match end, with the XP summary. |
| `users.{id}` | Private | That user only | `InboxChanged` | An invite or friend request arrives or is withdrawn, or someone declines yours. Carries `type` and `data`. |

Room events use `ShouldBroadcastNow`. `RoomStateUpdated` **does not carry the match state**; it only signals a change:

```json
{
  "roomId": "AB12CD",
  "log_lines": [ { "key": "dodged", "params": { "player": "Ana", "attacker": "Luis" } } ],
  "log_message": "Ana ha esquivado el ataque de Luis.",
  "card_action": { "card_id": 1, "source": "12", "target": "7" },
  "scene": { "card_id": 1, "source": "12", "potato": false, "targets": [ { "id": "7", "result": "dodged" } ] },
  "achievement_notifications": [ { "playerId": "12", "achievementId": "ach_luck" } ],
  "player_drew_extra_card": null,
  "kicked_player_id": null,
  "room_closed": false,
  "action_id": "0b6f…"
}
```

- `log_lines` carries the log sentences untranslated; each client writes them in its language. `log_message` is the same text already written.
- `scene` is an attack **already resolved** ([`AttackScene`](../backend/app/Support/AttackScene.php)): who, with what, and how each target fared (`hit`, `dodged` or `shielded`). It drives the table animation. An attack that can be dodged carries it when answered, not when played; otherwise it is `null`.
- `room_closed` means an admin closed the room.
- `action_id` is the `X-Action-Id` of the move behind the event. Whoever made it already has the board in the response and does not request it again.

---

## 9. Redis keys

Main keys expire after 24 hours. All `room:{id}*` keys are deleted with the room.

| Key | Type | Contents |
| --- | --- | --- |
| `active_rooms` | set | Existing room IDs. |
| `player:{pid}:room` | string | Player's current room. |
| `room:{id}:info` | hash | `name`, `owner_id`, `owner_name`, `is_private`, `password` (hash), `max_players`, `turn_timeout`, `is_debug`, `can_invite`, `is_solo`, `has_bots`. |
| `room:{id}:state` | hash | `status`, `game_over`, `winner_role`, `round_number`, current turn and expiry, `cleanup_token`, `last_blow` (latest elimination) and `final_blow` (the one that ended the match, sent as `game.final_blow` for the closing panels). |
| `room:{id}:players` | set | Player IDs. |
| `room:{id}:invites` | hash | Unanswered invites: person ID → `from` and `at`. |
| `user:{id}:invites` | set | Rooms that person is invited to. |
| `room:{id}:token:{uuid}` | string | `game_token` → `pid`. |
| `room:{id}:turn_order` | string (JSON) | Turn order. |
| `room:{id}:deck` | string (JSON) | Remaining deck. |
| `room:{id}:player:{pid}:info` | hash | `username`, `user_id`, `look` (the character, as JSON), `role`, `stress`, `acting_boss`, `is_online`, `is_dead`, `killer_name`, `is_guest`, `disconnected_at`. |
| `room:{id}:player:{pid}:stats` | hash | Damage, healing, cards, eliminations, dodges, steals, luck streak. |
| `room:{id}:player:{pid}:turn_state` | hash | `skip_next_turn`, attack flags, `must_discard`, `sabotage_id`. |
| `room:{id}:player:{pid}:perks` | hash | Equipped passives and `is_blocked`. |
| `room:{id}:player:{pid}:hand` | string (JSON) | Hand. |
| `room:{id}:player:{pid}:card_usage` | hash | Times each card was played. |
| `room:{id}:player:{pid}:known_cards` / `:new_cards` | set | Discovered before / in this match. |
| `room:{id}:pending_attack` | hash | `attacker`, `target`, `attack_token`. |
| `room:{id}:pending_multi_attack` | string (JSON) | Attacker, targets, dodgers, shielders, token. |
| `room:{id}:pending_sabotage` | string | Sabotaged player. |
| `room:{id}:luck_challenge:{pid}` | string (JSON) | `correct_color`, `challenge_id` (60 s). |
| `room:{id}:boss_grace_period` / `:acting_boss_grace_period` / `:ending_grace_period` | string | Grace window tokens. |
| `room:{id}:disconnecting:{pid}` | string | Disconnection lock (10 s). |
| `room:{id}:advancing_turn` | string | Turn advance lock (3 s). |
| `room:{id}:deeds` | string (JSON) | With bots: who did what to whom, as seen by the whole table. |
| `room:{id}:bot_look` | string | With bots: the next scheduled look; any other is ignored. |

---

## 10. Error codes

Domain errors answer `{ "error": "…", "type": "…" }`.

| `type` | HTTP | Meaning |
| --- | :---: | --- |
| `ROOM_NOT_FOUND` | 404 | Room missing or finished. |
| `ROOM_FULL` | 409 | No seats left. |
| `GAME_ALREADY_STARTED` | 403 | Started and you are not a member. |
| `ALREADY_IN_ANOTHER_ROOM` | 400 / 403 | You are in another room. |
| `PASSWORD_REQUIRED` / `INCORRECT_PASSWORD` | 403 | Private room. |
| `NOT_IN_ROOM` | 409 / 404 | You (or the target) are not in the room. |
| `NOT_LEADER` | 403 | Leader only. |
| `NOT_FRIENDS` | 403 | Only friends can be invited. |
| `ALREADY_INVITED` | 409 | Already invited, too many invites, or wait before repeating. |
| `CANNOT_KICK_SELF` | 422 | You cannot kick yourself. |
| `NOT_ENOUGH_PLAYERS` | 409 | Fewer than 3. |
| `GAME_NOT_STARTED` | 400 | `/sync` before start. |
| `PLAYER_NOT_FOUND` | 404 | No player record. |
| `NOT_YOUR_TURN` | 403 | Out of turn. |
| `INVALID_TARGET` | 404 / 422 | Invalid or out of range. |
| `CARD_NOT_IN_HAND` | 422 | Card not in hand. |
| `INVALID_ACTION` | 422 | Not allowed now. |
| `CANNOT_SKIP_DURING_ENDING` | 422 | Match about to end. |

Operations on the same room run one at a time (`SerializeRoom`): if the room is still busy after 3 s, the answer is `409 INVALID_ACTION`. In maintenance mode, creating or joining a room answers `503` with `errorType: MAINTENANCE`; a suspended account gets `403` with `errorType: ACCOUNT_SUSPENDED`.

Also `401` (no valid `game_token`), `429` (rate limit) and `403` when a guest tries to create a room.

---

## 11. The client side

| Responsibility | Frontend code |
| --- | --- |
| Room state and actions | `store/room/useRoomStore.ts` |
| Auto-join, errors → pages, kick | `hooks/room/useRoomSession.ts` |
| Waiting room events | `hooks/room/useRoomSockets.ts` |
| Live room list | `hooks/lobby/useLobby.ts`, `useLobbySockets.ts` |
| Inviting from a chair | `components/lobby/InviteFriendsDialog.tsx`, `hooks/room/useRoomInvites.ts` |
| Card and inbox | `components/inbox/`, `store/inbox/useInboxStore.ts`, `hooks/inbox/useInboxSocket.ts` |
| Room panel | `components/lobby/GlobalRoomManager.tsx` |
| Match reconnection and sync | `hooks/game/core/useLiveGame.ts`, `store/game/useGameStore.ts` |
| Match events and disconnection report | `hooks/game/network/useGameSockets.ts` |
| Leave on tab close | `hooks/game/network/useLeaveOnUnload.ts` → `utils/leaveRoom.ts` |
| When to request the board (grouping, own moves, retries) | `store/game/liveSync.ts` |
| Player actions | `store/game/useGameActions.ts` |
| Timers and pauses | `hooks/game/core/useGameTimers.ts` |

- The **client timer is only visual**; the server decides when a turn expires.
- Every action locks the interface until the response arrives.
- `ROOM_NOT_FOUND`, `ROOM_FULL`, `GAME_ALREADY_STARTED` and `ALREADY_IN_ANOTHER_ROOM` redirect to their error pages.

---

## 12. Matches against bots

One person, registered or guest, against 4 or 5 bots. `POST /solo` with `{ "players": 5 }` (or `6`) creates the room, seats the bots and deals in a single request; it returns `room_id` and `game_token`, like creating a room.

| Part | File |
| --- | --- |
| Starting and speeding up | [`SoloGameService`](../backend/app/Services/Game/Bots/SoloGameService.php) |
| Seating and removing bots | [`BotSeats`](../backend/app/Services/Game/Bots/BotSeats.php) |
| When each bot plays | [`BotDirector`](../backend/app/Services/Game/Bots/BotDirector.php) and [`BotMoveJob`](../backend/app/Jobs/BotMoveJob.php) |
| What it decides | [`BotBrain`](../backend/app/Services/Game/Bots/BotBrain.php) |
| What the table remembers | [`BotMemory`](../backend/app/Services/Game/Bots/BotMemory.php) |
| Names, tempers and pace | [`config/game/bots.php`](../backend/config/game/bots.php) |

**Room flags.** `is_solo` (in `room:{id}:info`) applies the rules in this section; `has_bots` makes the bots move. They are separate because a normal room can [have bots](#bots-in-a-normal-room) too. Each bot is a player with a negative ID (`-1`, `-2`…), `is_bot` and a `temper`, with no MySQL row.

**Appearance.** They wear a random character made of sheet metal: `CharacterLook::steel()` swaps the skin colour for a steel that nobody can pick or save, and [`robot.ts`](../frontend/src/components/character/robot.ts) uses it to draw the metal face and body.

**How they play.** Every `RoomStateUpdated` schedules a look at the table 2 s later. If it is a bot's turn to act, it answers an attack, takes the luck challenge or plays **one** card, through the same services and checks as a person. `AutoEndTurnJob` still runs for their turns in case one gets stuck.

**How they decide.** A bot gets what a person in its seat would see (`getPlayerData`), never the hidden roles. From that and what everybody has seen, it works out how likely each role layout is and picks whom to harm. It bluffs for the first three rounds, unless it can win now or is one hit from falling.

**Differences from a normal match**

- The room is not listed in `GET /rooms` and nobody else can join.
- The person's turn has **no time limit** (`turn_expires_at` = 0). Reaction windows are still 18 s.
- Bots wait for the role sheet to be closed (`pace: "begin"`) or, failing that, 45 s.
- Once the person is out, `pace: "fast"` speeds things up and `pace: "end"` plays the rest on the server without broadcasting each move (up to 8 s; if that is not enough, it carries on fast). Before that, the response is `422`.
- If the person leaves while still standing, the room is deleted. If already eliminated, the bots finish the match and the result is saved. Reloading the page does not count as leaving.

### Bots in a normal room

The leader can fill free seats with bots while waiting (`POST /rooms/{id}/bots`) and remove them (`DELETE /rooms/{id}/bots/{bot}`). Errors: `NOT_LEADER` 403, `GAME_ALREADY_STARTED` 409, `ROOM_FULL` 409 and `NOT_IN_ROOM` 404.

- **People come first.** If someone joins a full room, the last bot gives up its seat. If they share a name with a bot, the bot changes its name.
- A bot never leads. If only bots are left, the room closes.
- The usual rules apply: timed turns, a listed room, and bots count towards the minimum of 3.
- The match waits for nobody: before their first move, bots leave 12 s (`role_wait`) to look at the role.
- If no person is left standing, bots speed up on their own.

### What is saved

The match is saved like any other, with achievements and with XP [based on the people](levels.md#experience-with-bots). `games.bots` holds how many bots there were and `game_user.is_bot`, which ones.

In the admin panel, matches with bots are kept apart so they do not skew the data: they are left out of wins, duration, peak hours and card usage. They do count towards how many people play and return.

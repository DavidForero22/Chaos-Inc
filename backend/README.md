🌐 **English** · [Español](README.es.md)

[⬅️ Back to the README](../README.md)

# Chaos Resources — Backend

REST API, real-time event server and background processing for **Chaos Resources**, built with **Laravel 13**.

---

## Table of contents

1. [Tech stack](#tech-stack)
2. [Architecture](#architecture)
3. [Folder structure](#folder-structure)
4. [Getting started](#getting-started)
5. [Environment variables](#environment-variables)
6. [Data storage](#data-storage)
7. [REST API](#rest-api)
8. [Authentication and security](#authentication-and-security)
9. [Real time (Reverb)](#real-time-reverb)
10. [Jobs and scheduled tasks](#jobs-and-scheduled-tasks)
11. [Game configuration](#game-configuration)
12. [Error handling](#error-handling)
13. [Useful commands](#useful-commands)
14. [Related documentation](#related-documentation)

---

## Tech stack

| Package | Use |
| --- | --- |
| `laravel/framework` ^13 (PHP ^8.3) | Base framework. The Docker image uses PHP 8.4. |
| `laravel/sanctum` | Stateful SPA authentication (session cookies + CSRF). |
| `laravel/socialite` + `socialiteproviders/discord` | Google and Discord sign-in. |
| `laravel/reverb` | WebSocket server. |
| `intervention/image` | Unused since characters replaced photos. |
| `phpredis` extension | Redis client. |
| `laravel/pint`, `phpunit` | Code style and tests. |

External services: **MySQL 8.4** and **Redis** ([Valkey](https://valkey.io) 8 in Docker).

---

## Architecture

```text
HTTP request
   │
   ▼
Controller ──► FormRequest (validation)     Thin controllers: only translate HTTP ⇄ services
   │
   ▼
Service ──────► Redis (match state)         All business logic lives here
   │      └──► Eloquent / MySQL (persistence)
   ├────────► Event  ──► Reverb (WebSocket)  Notifies connected clients
   └────────► Job    ──► Queue (Redis)       Deferred resolutions and timers
```

- **Controllers** (`app/Http/Controllers`): receive, delegate and return JSON.
- **Services** (`app/Services`): game, room and authentication rules.
- **Resources** (`app/Http/Resources`): shape JSON responses.
- **Events** (`app/Events`): broadcast after each state change.
- **Jobs** (`app/Jobs`): timers and deferred resolutions.
- **Domain exceptions** (`app/Exceptions`): `RoomException`, `GameException`, `UserException`.

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Controller
    participant S as Service
    participant R as Redis
    participant WS as Reverb

    C->>API: POST /rooms/{id}/action
    API->>S: validated data
    S->>R: read and change state
    S->>WS: RoomStateUpdated
    WS-->>C: notice to every player
    C->>API: POST /rooms/{id}/sync
    API-->>C: that player's view of the state
```

### Real-time execution model

Matches are **not** stored in MySQL while being played: their state lives in Redis. When a match ends, `GameFinalizationService` persists the result and schedules the Redis cleanup.

---

## Folder structure

```text
backend/
├── app/
│   ├── Events/               # RoomListUpdated, RoomStateUpdated, GameStarted, GameFinalized
│   ├── Exceptions/           # RoomException, GameException, UserException
│   ├── Http/
│   │   ├── Controllers/      # Auth/, Lobby/, Admin/, GalleryController and ReportController
│   │   ├── Middleware/       # IsAdmin, IsDebugRoom, EnsureAccountActive, BlockDuringMaintenance,
│   │   │                     # SerializeRoom, SetLocale
│   │   ├── Requests/         # FormRequests by domain
│   │   └── Resources/        # JSON transformers
│   ├── Jobs/                 # Timers and deferred resolutions
│   ├── Models/               # User, Game, GameUser, Card, Achievement, Friendship, SocialAccount,
│   │                         # PlayerReport, Announcement, AdminAction, Setting…
│   ├── Policies/             # UserPolicy
│   ├── Providers/            # AppServiceProvider (rate limiters, Socialite)
│   ├── Services/
│   │   ├── GalleryService.php
│   │   ├── Admin/            # User, Game, Room, Analytics, Dashboard, ContentStats, Moderation,
│   │   │                     # Report, Announcement, Audit, Export and System (all *Service)
│   │   ├── Auth/             # AuthService, SocialAuthService, FriendshipService, TokenService,
│   │   │                     # AccountAnonymizer
│   │   ├── Lobby/            # LiveRoomService
│   │   └── Game/
│   │       ├── LiveGameService.php   # Match start and state view (/sync)
│   │       ├── DebugService.php      # Debug room tools
│   │       ├── Actions/              # GameActionService, GameReactionService, CardEffectService
│   │       ├── Engine/               # Turn, Deck, Combat, CardValidation, PlayerHand, Experience, Achievement
│   │       └── Status/               # Disconnection, Reconnection, GameFinalization
│   └── Support/              # CardHelper, CardTexts, CastHelper, CharacterLook, Festivity, GameLog,
│                             # LiveGameHelper, RoomKeys, RoomLock, RoomSnapshot, RoomLogger
├── bootstrap/app.php         # Routes, middleware (statefulApi, CSRF) and exceptions
├── config/                   # Laravel config + config/game/*
├── database/                 # migrations/ and seeders/
├── lang/es/                  # Server texts in Spanish (log.php: match log)
├── routes/                   # api.php, web.php (OAuth), channels.php, console.php
└── tests/
```

---

## Getting started

The recommended way is **Docker Compose** from the repository root (see the [main README](../README.md#getting-started)). Without Docker:

**Requirements:** PHP 8.3+ with `pdo_mysql`, `mbstring`, `exif`, `pcntl`, `bcmath`, `gd` and `redis`; Composer; MySQL 8.4; Redis.

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Point `.env` to your local services, then:

```bash
php artisan migrate --seed       # Tables, cards, achievements and super admin
php artisan storage:link         # Public storage link

# One terminal each:
php artisan serve                # API at http://localhost:8000
php artisan reverb:start         # WebSockets on port 8080
php artisan queue:work           # Processes jobs (required by the game)
php artisan schedule:work        # Scheduled tasks
```

> The **queue worker is essential**: without it turns never expire, unanswered attacks are not resolved and disconnections are not handled.

---

## Environment variables

Full commented template in [`.env.example`](.env.example).

| Variable | Description |
| --- | --- |
| `APP_KEY`, `APP_URL`, `FRONTEND_URL` | Application key and backend and frontend URLs. |
| `DB_*` | MySQL connection. |
| `REDIS_*` | Redis connection, for match state **and** the queue. |
| `SESSION_DRIVER`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS` | Session and domains allowed for cookie auth. |
| `BROADCAST_CONNECTION=reverb`, `REVERB_*` | WebSocket server. `REVERB_APP_KEY` must match the frontend's. |
| `GOOGLE_*`, `DISCORD_*` | OAuth credentials (see [social sign-in](../docs/social-auth.md)). |
| `SUPER_ADMIN_USERNAME / EMAIL / PASSWORD` | Admin account created by the seeder. |

---

## Data storage

<p align="center">
  <img src="../docs/assets/admin.png" alt="Admin panel with analytics" width="820">
</p>

### MySQL (persistence)

| Table | Contents |
| --- | --- |
| `users` | Registered users and guests, role, character (`look`), `total_xp`. Soft delete. |
| `social_accounts` | Linked Google/Discord accounts. |
| `friendships` | Friend relations. |
| `games` | One row per finished match. |
| `game_user` | Each player's participation and statistics. |
| `game_card_usage` | Card usage per user and match. |
| `cards`, `user_discovered_cards` | Card catalogue and discovered collection. |
| `achievements`, `achievement_user` | Achievement catalogue and unlocks. |
| `player_reports` | Reports between players. |
| `announcements`, `settings` | Website announcements and settings such as maintenance mode. |
| `admin_actions` | Log of what each admin does. |
| `sessions`, `password_reset_tokens`, `personal_access_tokens`, `cache`, `jobs` | Standard Laravel tables. |

### Redis (ephemeral state)

Live rooms and matches, 24 h expiry, keys `room:{roomId}:…`.

| Key | Type | Contents |
| --- | --- | --- |
| `active_rooms` | set | Existing rooms. |
| `player:{playerId}:room` | string | Player's room. |
| `room:{id}:info` / `:state` | hash | Configuration and state. |
| `room:{id}:players` | set | Players. |
| `room:{id}:token:{uuid}` | string | Game token → player. |
| `room:{id}:turn_order`, `:deck` | string (JSON) | Turn order and deck. |
| `room:{id}:player:{pid}:info / stats / turn_state / perks` | hash | Player data. |
| `room:{id}:player:{pid}:hand` | string (JSON) | Hand. |
| `room:{id}:pending_*`, `:luck_challenge:{pid}` | hash / string | Pending responses. |
| `room:{id}:*_grace_period` | string | Disconnection grace windows. |

Details in [`docs/rooms.md`](../docs/rooms.md).

---

## REST API

Every route hangs from `/api/v1` (except OAuth and `sanctum/csrf-cookie`). Defined in [`routes/api.php`](routes/api.php).

| Group | Routes | Access |
| --- | --- | --- |
| **Health** | `GET /api/health`, `GET /up` | Public |
| **Authentication** | `POST /register`, `/login`, `/guest-login` | Public (`auth` limit) |
| **Public data** | `GET /rooms`, `/rooms/{id}`, `/cards`, `/leaderboard` | Public (`api` limit) |
| **Rooms** | `POST /rooms`, `PUT /rooms/{id}`, `/join`, `/leave`, `/kick`, `/report-disconnect` | Authenticated |
| **Match** | `/start`, `/sync`, `/action`, `/end-turn`, `/react`, `/react-multi`, `/react-discard`, `/discard`, `/discard-perks`, `/luck-challenge` | Authenticated + game token |
| **Debug** | `POST /rooms/{id}/debug` | Admin + debug room |
| **Session and profile** | `GET /me`, `/me/games`, `/me/pieces`, `POST /me/secret-room`, `/logout`, `/logout-all`, `GET/PUT/DELETE /users/{user}`, `PUT /users/{user}/look` | Authenticated |
| **Social sign-in** | `DELETE /users/{user}/social/{provider}` (plus `/auth/{provider}/…` in `web.php`) | Authenticated |
| **Friends** | `GET /friends`, `/pending`, `/sent`, `POST /friends/{user}/request\|accept\|reject\|cancel`, `DELETE /friends/{user}` | Authenticated |
| **Matches and history** | `GET /games`, `/games/{game}`, `/users/{user}/games` | Authenticated |
| **Gallery** | `GET /gallery` | Authenticated |
| **Moderation** | `POST /reports` (report a player) | Authenticated (10 / minute) |
| **Announcements** | `GET /announcements/current` | Public (`api` limit) |
| **Administration** | `GET /analytics`, `POST /users`, `POST /games`, `POST /users/{user}/temp-password`, `DELETE /rooms/{id}` | Admin |
| **Control room** (`/admin/…`) | `GET /overview`, `/content`, `/system`, `POST /system/clear-cache`<br>`GET /live-rooms`, `POST /live-rooms/{id}/close`<br>`GET /moderation`, `/users/{user}/dossier`, `POST /users/{user}/approve\|rename\|suspend\|unsuspend`<br>`GET /reports`, `POST /reports/{report}/resolve`<br>`GET/POST /announcements`, `POST /announcements/{announcement}/withdraw`, `/maintenance`<br>`GET /actions`, `/export/users`, `/export/games` | Admin |

Detailed references: [rooms and match](../docs/rooms.md), [friends](../docs/friendships.md), [OAuth](../docs/social-auth.md).

### Rate limiting

| Limiter | Limit | Key |
| --- | --- | --- |
| `api` | 50 / minute | User ID or IP |
| `auth` | 10 / minute | IP |
| `game-actions` | 60 / minute per user and 600 / minute per IP | User ID and IP |

Exceeding them returns `429`.

---

## Authentication and security

- **Sanctum in SPA mode**: cookie session and CSRF token for writes. CSRF exceptions: `broadcasting/auth` and `rooms/*/leave` (protected by the game token, allows `sendBeacon`).
- **CORS** restricted to `FRONTEND_URL` and development origins, with credentials.
- **Three kinds of user:** admin, registered and **guest** (plays, but cannot create rooms or accumulate progress).
- **Authorisation:** `IsAdmin`, `IsDebugRoom` and `UserPolicy`.
- **Suspended accounts and closed sessions:** `EnsureAccountActive` cuts access on the next request, on every device.
- **Maintenance mode:** `BlockDuringMaintenance` answers `503` when creating or joining rooms. Matches in progress continue and admins are not affected.
- **One move at a time per room:** `SerializeRoom` takes a Redis lock (`RoomLock`). If it cannot get it within 3 s, it answers `409`.
- **Passwords** are hashed (`bcrypt`), including private room passwords in Redis.
- **Game token:** UUID per player and room.

---

## Real time (Reverb)

| Channel | Type | Events | Use |
| --- | --- | --- | --- |
| `lobby` | public | `RoomListUpdated` | Refresh the room list. |
| `room.{roomId}` | **presence** | `RoomStateUpdated`, `GameStarted` | Room and match state; presence shows who is connected. |
| `users.{id}` | private | `GameFinalized` | XP summary at match end. |

---

## Jobs and scheduled tasks

All jobs run on the `redis` queue and use **unique tokens** to ignore stale runs.

| Job | Scheduled when | Does |
| --- | --- | --- |
| `AutoEndTurnJob` | Turn start (`timeout + 3 s`) | Skips an idle turn. |
| `ResolveSingleAttackJob` | Dodgeable attack (18 s) | Applies damage. |
| `ResolveMultiAttackJob` | Mass attack (18 s) | Damages non-responders. |
| `ResolveSabotageJob` | Sabotage (18 s) | Discards a random card. |
| `ResolveLuckChallengeJob` | Luck challenge (18 s) | Skips the turn. |
| `ProcessDisconnectionJob` | Disconnect or leave (4 s) | Confirms and processes it. |
| `InheritBossRoleJob` | Boss disconnected (10 s) | Assigns an acting boss. |
| `CheckVictoryJob` | Abandonment (12 s) | Closes the match. |
| `CleanupRoomJob` | Match end (10 s) | Deletes the room keys. |

**Scheduled tasks**: `scheduler-heartbeat`, every minute, which tells the control room that the scheduler is running, and `purge-guests`, hourly. Anonymises and soft-deletes guests older than 24 hours, keeping match statistics (`php artisan guests:purge`).

---

## Game configuration

| File in `config/game/` | Contents |
| --- | --- |
| `cards.php` | Card catalogue (17 definitions) with deck `count`. |
| `perks.php` | Allowed passive keys and names. |
| `chaotic.php` | Probability and minimum position of chaotic cards. |
| `achievements.php` | The 45 existing achievements. They must match the frontend's. |

Rule constants in code: max stress (5 Boss / 4 rest), XP (win 100, loss 30, elimination 20, MVP 15; max level 50) and role distribution (`LiveGameHelper`).

Match log sentences are in [`lang/es/log.php`](lang/es/log.php); other server texts are in the remaining `lang/es/` files. `SetLocale` picks the language among `config('app.locales')` (only `es` today).

---

## Error handling

```json
{ "error": "La sala está llena.", "type": "ROOM_FULL" }
```

`type` is stable and drives the frontend behaviour.

| Exception | Types |
| --- | --- |
| `RoomException` | `ROOM_NOT_FOUND`, `NOT_IN_ROOM`, `PASSWORD_REQUIRED`, `INCORRECT_PASSWORD`, `ROOM_FULL`, `NOT_LEADER`, `CANNOT_KICK_SELF`, `ALREADY_IN_ROOM`, `PLAYER_NOT_FOUND`, `NOT_ENOUGH_PLAYERS`, `ALREADY_IN_ANOTHER_ROOM` |
| `GameException` | `GAME_ALREADY_STARTED`, `GAME_NOT_STARTED`, `NOT_YOUR_TURN`, `INVALID_TARGET`, `CARD_NOT_IN_HAND`, `INVALID_ACTION`, `CANNOT_SKIP_DURING_ENDING`, `GAME_OVER` |
| `UserException` | `EMAIL_ALREADY_EXISTS`, `USERNAME_ALREADY_EXISTS`, `INVALID_DATA`, `GENERAL_ERROR` |

Middleware and sign-in use `errorType` instead of `type`: `ACCOUNT_SUSPENDED` (403) and `MAINTENANCE` (503).

`RoomLogger` **only logs in debug rooms**.

---

## Useful commands

```bash
php artisan migrate --seed          # Migrate and seed
php artisan migrate:fresh --seed    # Reset the database
php artisan guests:purge            # Purge expired guests
php artisan admin:password <email>  # Change an admin's password
php artisan queue:work              # Process the queue
php artisan reverb:start --debug    # WebSockets with traces
php artisan route:list              # List routes
./vendor/bin/pint                   # Format code
php artisan test                    # Run the tests
```

---

## Related documentation

- [Main README](../README.md)
- [Rooms and matches](../docs/rooms.md)
- [Friend system](../docs/friendships.md)
- [Social sign-in](../docs/social-auth.md)
- [Card system](../docs/cards-system.md) and [creating new cards](../docs/new-cards.md)
- [Achievements](../docs/achievements.md)
- [Levels and experience](../docs/levels.md)
- [Deployment guide](../DEPLOYMENT.md)

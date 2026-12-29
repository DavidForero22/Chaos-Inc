🌐 **English** · [Español](README.es.md)

# Chaos Resources

> A real-time multiplayer card game for the browser, where revolvers are staplers, bullets are "reply all" emails and the goal is to **survive the restructuring**.

**Chaos Resources** moves the tension of the board game [Bang!](https://en.wikipedia.org/wiki/Bang!_(card_game)) from the Wild West to a modern office on the verge of collapse. It is a complete web platform: user accounts, guests, real-time rooms, friendships, achievements, experience levels, leaderboard and admin panel.

This is my final project for the Spanish higher vocational degree in **Web Application Development**. The game interface is in Spanish.

- Repository: <https://github.com/DavidForero22/Chaos-Inc>

<p align="center">
  <img src="docs/assets/gameplay.gif" alt="A Chaos Resources match: the boss attacks and the rival reacts" width="820">
</p>

---

## Table of contents

1. [The game](#the-game)
2. [Screenshots](#screenshots)
3. [Features](#features)
4. [Tech stack](#tech-stack)
5. [Architecture](#architecture)
6. [Performance and security](#performance-and-security)
7. [Repository layout](#repository-layout)
8. [Getting started](#getting-started)
9. [Environment variables](#environment-variables)
10. [Documentation](#documentation)

---

## The game

Matches are built on distrust. Except for the **Boss**, whose identity is public from the start, every player keeps their role hidden.

| Role | Win condition |
| --- | --- |
| **Boss** (*Jefe*) | Eliminate every Unionist and the Intern. |
| **Secretary** (*Secretario*) | Protect the Boss. Wins if the Boss wins. |
| **Unionist** (*Sindicalista*) | Eliminate the Boss to "free" the company. |
| **Intern** (*Becaria*) | The agent of chaos: must be the last one standing to become Boss. |

A match takes **3 to 6 players**. Roles depend on the number of players:

| Players | Boss | Secretary | Intern | Unionists |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 1 | 0 | 1 | 1 |
| 4 | 1 | 0 | 1 | 2 |
| 5 | 1 | 1 | 1 | 2 |
| 6 | 1 | 1 | 1 | 3 |

### Core mechanics

- **Stress instead of health.** Each player has a stress bar. Reaching the maximum (5 for the Boss, 4 for everyone else) causes *burnout* and eliminates them.
- **Round table and range.** Players sit in a circle and can only attack someone within range (1 by default). Some passive cards change it.
- **Cards by effect:** attacks, healing, defences (dodge), utilities (steal, sabotage, block…), **passives** (permanent equipment) and **chaotic cards** with extreme effects that require sacrificing another card.
- **Timed turns.** Each turn has a time limit set per room (60–120 s). When it runs out, the turn is skipped automatically.

### A turn

1. **Supplies:** the player draws two cards from the deck.
2. **Office:** they play as many cards as they want (only one single-target attack per turn, barring special cards).
3. **Discard:** if they hold more cards than their hand limit (which depends on their current stress), they must discard before ending the turn.

```mermaid
flowchart LR
    A["Draw 2 cards"] --> B["Play cards"]
    B --> C{"More cards than<br/>the hand limit?"}
    C -->|"yes"| D["Discard"]
    C -->|"no"| E["End of turn"]
    D --> E
    E --> F["Next player"]
    B -.->|"time runs out"| E
```

### Look and feel

A **"Bureaucratic-Punk"** interface: cardboard textures, notebook paper, ink stamps and wood, with modals that look like case files. The board is *landscape-first*: on phones held upright the game asks you to rotate the device.

---

## Screenshots

| Main menu | Waiting room |
| :---: | :---: |
| <img src="docs/assets/home.png" alt="Main menu" width="420"> | <img src="docs/assets/waiting-room.png" alt="Waiting room" width="420"> |
| **Game board** | **End of match** |
| <img src="docs/assets/board.png" alt="Game board" width="420"> | <img src="docs/assets/game-over.png" alt="End of match" width="420"> |
| **Profile and statistics** | **Admin panel** |
| <img src="docs/assets/profile.png" alt="Profile and statistics" width="420"> | <img src="docs/assets/admin.png" alt="Admin panel" width="420"> |
| **Card gallery** | **Dark theme** |
| <img src="docs/assets/gallery.png" alt="Gallery of discovered cards" width="420"> | <img src="docs/assets/board-dark.png" alt="Game board with the dark theme" width="420"> |

The players in the screenshots are simulated.

---

## Features

- **Several ways to sign in:** email and password, **Google**, **Discord**, or as a **guest** without registering.
- **Real-time rooms:** public or password-protected rooms, a live room list, waiting room, kicking players and shareable links.
- **Real-time matches** over WebSockets, with fault-tolerant reconnection and automatic inheritance of the Boss position if the Boss disconnects.
- **Friend system:** send, accept, reject and remove.
- **Progression:** experience, levels (up to 50), **46 achievements**, coins and a shop of character pieces, a gallery of collectibles and discovered cards.
- **Profile and statistics:** match history, performance charts, custom character.
- **Global leaderboard.**
- **Control room** (admin): overview, analytics, users, matches, live rooms, name and report moderation, suspensions, announcements, maintenance mode, action log and CSV export.
- **Light and dark themes,** automatic or chosen by the player, and **seasonal decorations** on five festivities.
- **Accessibility:** keyboard navigation, visible focus and contrast checked in both themes.
- **Ready for several languages:** website and server texts live in catalogues. Only Spanish is available today.
- **Debug rooms** (admins only) with tools to manipulate a match and test the game.
- **Privacy:** guests are anonymised and archived automatically after 24 hours, keeping the match statistics.

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Zustand, React Router, Tailwind CSS 4 + CSS Modules, Axios, Laravel Echo + pusher-js, i18next, ECharts |
| **Backend** | PHP 8.3+ (PHP 8.4 in Docker), Laravel 13, Laravel Sanctum (stateful cookie authentication), Laravel Socialite (Google and Discord), Laravel Reverb (WebSockets) |
| **Data** | MySQL 8.4 (users, history, achievements) and Redis/Valkey (live rooms and matches, queues) |
| **Infrastructure** | Docker and Docker Compose, FrankenPHP (Caddy), Nginx (frontend in production), Coolify |
| **Tooling** | Bun (frontend package manager), Composer, ESLint, PHPUnit, Laravel Pint |

---

## Architecture

Chaos Resources follows a **hybrid decoupled** model: a React SPA consumes a private Laravel REST API and receives real-time events over WebSockets.

```mermaid
flowchart LR
    subgraph Browser
        SPA["React SPA<br/>(Zustand + Axios + Echo)"]
    end

    subgraph Server
        API["Laravel API<br/>(FrankenPHP)"]
        WS["Laravel Reverb<br/>(WebSockets)"]
        Q["Queue workers<br/>+ Scheduler"]
    end

    MySQL[("MySQL<br/>persistence")]
    Redis[("Redis / Valkey<br/>match state and queues")]

    SPA -- "REST + session cookies" --> API
    SPA <-- "real-time events" --> WS
    API -- "broadcast" --> WS
    API <--> MySQL
    API <--> Redis
    Q <--> Redis
    Q <--> MySQL
    Q -- "broadcast" --> WS
```

1. **Action:** the player does something (for example, plays a card) through REST.
2. **Processing:** the backend validates the move, updates the state in Redis and broadcasts an event on a presence channel.
3. **Broadcast:** every connected player receives the event and resynchronises with the server, updating their Zustand stores.
4. **Timers and deferred resolutions:** turn timers, reaction windows and disconnections are handled by delayed queue jobs.

**Key decisions:**

- **Redis is the source of truth for live matches.** Rooms and matches are ephemeral (24 h TTL); only the final result is persisted to MySQL.
- **The server is authoritative.** The client never decides the outcome of a move: it sends the intention and receives the resulting state.
- **Stateful cookie authentication.** Sanctum in SPA mode with CSRF protection; guests are real users flagged `is_guest`.
- **A per-match token (`X-Game-Token`)** identifies the player inside a room.

---

## Performance and security

The application was audited and improved while preparing its deployment. Figures were measured locally, with the server limited to one CPU core:

| Measure | Before | After |
| --- | :---: | :---: |
| Home page weight | 1287 KB | 464 KB |
| Largest Contentful Paint | 1.5 s | 0.9 s |
| Profile page weight | 2311 KB | 809 KB |
| API latency during 6 concurrent logins | 679 ms | 18 ms |
| Requests per second | 195 | 336 |
| SQL queries per match sync | 8 | 3 |

```mermaid
flowchart LR
    U["Browser"] -- "HTTPS" --> P["Caddy<br/>TLS + compression"]
    P --> F["Nginx<br/>SPA"]
    P --> B["FrankenPHP<br/>Laravel API"]
    P --> W["Reverb<br/>WebSockets"]
    B --> D[("MySQL 8.4")]
    B --> R[("Valkey")]
```

On the security side, the review covered social sign-in (verified emails only and no automatic account linking), rate limits and access to the debug tools, among other points, and the project was upgraded to Laravel 13 and MySQL 8.4.

---

## Repository layout

```text
Chaos-Inc/
├── backend/                  # Laravel API + WebSockets + queues  → backend/README.md
├── frontend/                 # React + TypeScript SPA             → frontend/README.md
├── docker/                   # Dockerfiles, Caddyfile, nginx.conf and entrypoint
├── docs/                     # Detailed technical documentation
├── docker-compose.yml        # Local development environment
├── docker-compose-vps.yml    # Single-server production with HTTPS
├── docker-compose-prod.yml   # Production with Docker Compose
├── docker-compose-coolify.yml# Production on Coolify
├── DEPLOYMENT.md             # Deployment guide (DEPLOYMENT.es.md in Spanish)
└── .env.example              # Root environment variables
```

---

## Getting started

### Requirements

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose.
- Git.

### Development environment with Docker

1. **Clone the repository**

   ```bash
   git clone https://github.com/DavidForero22/Chaos-Inc
   cd Chaos-Inc
   ```

2. **Create the three `.env` files** from their templates

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. **Fill in the required values**
   - `.env` (root): `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD` and `REDIS_PASSWORD`.
   - `backend/.env`: `APP_KEY`, the Reverb credentials (`REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET`), the super admin data (`SUPER_ADMIN_*`) and, to try social sign-in, the Google and Discord OAuth credentials.
   - `frontend/.env`: `VITE_REVERB_APP_KEY` (same value as `REVERB_APP_KEY`).

   To generate the `APP_KEY`:

   ```bash
   docker compose run --rm backend php artisan key:generate
   ```

4. **Start the services**

   ```bash
   docker compose up -d --build
   ```

   On start-up the backend waits for MySQL, then runs the migrations and seeders (cards, achievements and super admin) automatically.

5. **Open the application**

   | Service | URL |
   | --- | --- |
   | Frontend | <http://localhost:5173> |
   | API | <http://localhost:8000> (`/api/v1/health` to check it) |
   | WebSockets (Reverb) | `ws://localhost:8080` |
   | MySQL | `localhost:3307` |
   | Redis (Valkey) | `localhost:6379` |

To destroy containers and volumes and start from scratch:

```bash
docker compose down -v
```

> **Note:** in development, Redis runs a `FLUSHALL` every time it starts, so live rooms and matches are lost when the container restarts.

### Services in `docker-compose.yml`

| Service | Role |
| --- | --- |
| `frontend` | Vite development server with hot reload (Bun). |
| `backend` | Laravel API served by FrankenPHP. |
| `reverb` | WebSocket server (`php artisan reverb:start`). |
| `worker` | Processes the job queue (3 replicas). |
| `scheduler` | Runs scheduled tasks (`php artisan schedule:work`). |
| `mysql` | Relational database. |
| `redis` | Match state and queues (Valkey 8 image). |

### Running without Docker

Requires PHP 8.3+ with the `phpredis` extension, Composer, MySQL, Redis and [Bun](https://bun.sh). See [`backend/README.md`](backend/README.md) and [`frontend/README.md`](frontend/README.md) for the detailed steps.

### Production deployment

See [`DEPLOYMENT.md`](DEPLOYMENT.md): the recommended option is `docker-compose-vps.yml` (a single server with automatic HTTPS); it also covers `docker-compose-prod.yml` and `docker-compose-coolify.yml`.

---

## Environment variables

**Three `.env` files** are needed, one per layer. Each folder ships a documented `.env.example`.

| File | Purpose |
| --- | --- |
| [`.env.example`](.env.example) | MySQL and Redis credentials, and base URLs (`DOMAIN`, `API_URL`, `FRONTEND_URL`) used by Docker Compose. |
| [`backend/.env.example`](backend/.env.example) | Laravel configuration: database, Redis, session/Sanctum, Reverb, OAuth and super admin. |
| [`frontend/.env.example`](frontend/.env.example) | Client connection to Reverb and, optionally, the API URL. |

> `.env` files are excluded from Git. Never commit real credentials.

---

## Documentation

| Document | Contents |
| --- | --- |
| [`backend/README.md`](backend/README.md) | Backend architecture, structure, API, jobs, scheduled tasks and configuration. |
| [`frontend/README.md`](frontend/README.md) | Frontend architecture, structure, routing, state, network layer and sockets. |
| [`docs/rooms.md`](docs/rooms.md) | **Rooms and matches:** room lifecycle, tokens, disconnection and reconnection, turn flow, reactions and match end. |
| [`docs/friendships.md`](docs/friendships.md) | **Friend system:** data model, endpoints, rules and request states. |
| [`docs/social-auth.md`](docs/social-auth.md) | **Social sign-in:** OAuth flow with Google and Discord, linking and unlinking accounts, error handling. |
| [`docs/cards-system.md`](docs/cards-system.md) | **Card system:** catalogue, deck and dealing, instances, how a card is played, passives, chaotic cards, statistics and gallery. |
| [`docs/new-cards.md`](docs/new-cards.md) | **Guide to creating new cards:** configuration, validation, effect, database, frontend and testing. |
| [`docs/achievements.md`](docs/achievements.md) | **Achievements:** catalogue, when they are evaluated, notifications and a guide to adding new ones. |
| [`docs/levels.md`](docs/levels.md) | **Levels and experience:** how XP is earned, the level curve and how to change the system. |
| [`DEPLOYMENT.md`](DEPLOYMENT.md) | Production deployment guide. |

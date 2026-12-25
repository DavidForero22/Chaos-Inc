🌐 **English** · [Español](README.es.md)

[⬅️ Back to the README](../README.md)

# Chaos Resources — Frontend

Single-page application for **Chaos Resources**, built with **React 19 + TypeScript + Vite**. It consumes the Laravel REST API and receives match events in real time over WebSockets.

---

## Table of contents

1. [Tech stack](#tech-stack)
2. [Getting started](#getting-started)
3. [Environment variables](#environment-variables)
4. [Folder structure](#folder-structure)
5. [Routing](#routing)
6. [State management](#state-management)
7. [Network layer (API)](#network-layer-api)
8. [Real time (WebSockets)](#real-time-websockets)
9. [Main flows](#main-flows)
10. [Local storage](#local-storage)
11. [Styling and design](#styling-and-design)
12. [Build and deployment](#build-and-deployment)
13. [Related documentation](#related-documentation)

---

## Tech stack

| Technology | Use |
| --- | --- |
| **React 19** + **TypeScript** (`strict`) | Typed user interface. |
| **Vite 6** | Dev server and bundling. |
| **React Router 7** | Routing with lazy pages. |
| **Zustand** | Global state. |
| **Axios** | HTTP client with interceptors. |
| **Laravel Echo** + **pusher-js** | WebSocket client for Reverb. |
| **Tailwind CSS 4** + **CSS Modules** | Utilities and complex component styles. |
| **i18next** + **react-i18next** | Website texts, in `src/locales`. |
| **ECharts** | Profile and admin charts. |
| **react-icons** | Icons. |
| **Bun** | Package manager and runtime. |
| **ESLint** | Static analysis. |

---

## Getting started

### With Docker (recommended)

From the repository root, `docker compose up -d --build` brings up the whole environment, including this frontend with hot reload at <http://localhost:5173>. See the [main README](../README.md#getting-started).

### Without Docker

Needs [Bun](https://bun.sh) and the backend running (see [`backend/README.md`](../backend/README.md)).

```bash
cd frontend
cp .env.example .env     # fill in VITE_REVERB_APP_KEY
bun install
bun run dev              # http://localhost:5173
```

### Scripts

| Script | Description |
| --- | --- |
| `bun run dev` | Dev server with hot reload. |
| `bun run build` | Checks texts and colours, builds into `dist/` and writes the HTML of each page ([`prerender.ts`](scripts/prerender.ts)). |
| `bun run preview` | Serves the production build locally. |
| `bun run lint` | ESLint. |
| `bun run check:texts` | Fails if a text is missing in any language. Also runs on build. |
| `bun run check:colors` | Fails if a new hard-coded colour appears. Also runs on build; `--update` accepts the current ones. |
| `bunx tsc --noEmit` | Type check (not part of `build`). |

> `vite.config.ts` uses `strictPort: true`: port 5173 is the origin the backend allows in CORS.

---

## Environment variables

Template in [`.env.example`](.env.example). `VITE_*` variables are **embedded at build time**.

| Variable | Description | Local value |
| --- | --- | --- |
| `VITE_API_URL` | Backend base URL, without `/api/v1`. Optional. | `http://localhost:8000` |
| `VITE_REVERB_APP_KEY` | Reverb public key, **same** as `REVERB_APP_KEY`. | — |
| `VITE_REVERB_HOST` | WebSocket host. | `localhost` |
| `VITE_REVERB_PORT` | Reverb port. | `8080` |
| `VITE_REVERB_SCHEME` | `http` locally, `https` in production. | `http` |

---

## Folder structure

```text
frontend/
├── scripts/                  # Text and colour checks, and the HTML of each page
├── public/                   # Static images: cards, roles, achievements, guide, extras…
├── src/
│   ├── main.tsx              # Entry point: plays the intro and requests boot.tsx
│   ├── boot.tsx              # Mounts the React app
│   ├── intro/                # Start-up animation (the fight): scene, drawings and control
│   ├── App.tsx               # Router and global components
│   ├── echo.ts               # Laravel Echo instance
│   ├── api/axios.ts          # HTTP client and interceptors
│   ├── prerender.tsx         # Renders the text pages at build time
│   ├── i18n/                 # Language, formats and texts with tags (RichText)
│   ├── locales/es/           # Spanish texts, in groups: base, play and pages
│   ├── styles/               # Themes, folder styles and fonts
│   ├── pages/                # One per route, plus errors/
│   ├── layouts/              # Notebook and error layouts
│   ├── components/           # game/, lobby/, rooms/, profile/, admin/, character/, festive/,
│   │                         # report/, how-to-play/, ui/
│   ├── hooks/                # Reusable logic by domain
│   ├── store/                # Zustand stores by domain
│   ├── types/                # Types shared with the API
│   ├── data/                 # Static data: roles, perks, achievements, versions
│   └── utils/                # Experience, logger, leaving a room
├── vite.config.ts
├── eslint.config.js
└── tsconfig.json
```

---

## Routing

<p align="center">
  <img src="../docs/assets/profile-tour.gif" alt="Tour of the application pages" width="820">
</p>

Defined in [`src/App.tsx`](src/App.tsx); pages are lazy loaded.

| Route | Page | Notes |
| --- | --- | --- |
| `/` | Main menu | Notebook layout |
| `/rooms` | Room list | Notebook layout |
| `/rooms/:id` | `RoomJoinInterceptor` | Shareable link; stores the ID and redirects to `/rooms`. |
| `/game/:id` | Game board | Full screen |
| `/leaderboard` | Leaderboard | |
| `/profile`, `/profile/:userId` | Own and public profile | Guests see a reduced view |
| `/how-to-play`, `/know-more` | Guide and changelog | |
| `/legal`, `/privacy`, `/rules`, `/accessibility` | Legal notice, privacy, rules and accessibility | |
| `/archivo` | Secret room | Grants an achievement |
| `/pruebas/partida` | Test bench | Match against bots, no server |
| `/admin` | Admin panel | Protected by `AdminGuard` |
| `/social-error` | Social sign-in error | Reads `?error=` (`email_taken`, `provider_taken`, `email_unverified`, `account_exists`, `account_suspended`, `oauth_failed`) |
| `/room-not-found`, `/room-full`, `/game-already-started`, `/already-in-another-room`, `/unauthorized`, `/user-not-found` | Error pages | Chosen by the API's `type` |
| `*` | 404 | |

Always mounted: `GlobalRoomManager`, `AchievementNotification`, `Toast` and `GlobalLoader`.

---

## State management

**Zustand**, one store per domain in `src/store/`.

| Store | Responsibility |
| --- | --- |
| `auth/useAuthStore` | Authenticated user; persisted and synced across tabs. |
| `auth/useFriendsStore` | Friends and pending requests. |
| `room/useRoomStore` | Current room, game token and waiting room. |
| `game/useGameStore` | Match state (the `/sync` view). |
| `game/useGameActions` | Player actions, locked while a request is in flight. |
| `game/useGameUIStore`, `game/useTimerStore` | Visual state and timers. |
| `profile/*`, `leaderboard/*`, `admin/*` | Page data. |
| `ui/*` | Toasts, match log, loader, achievements. |

**Design principle:** the client **does not compute** move outcomes. It sends the intention and the response replaces the local state.

---

## Network layer (API)

[`src/api/axios.ts`](src/api/axios.ts): Axios with `baseURL = {VITE_API_URL}/api/v1`, `withCredentials` and `withXSRFToken`.

The request interceptor shows the global loader (unless `hideLoader`) and adds **`X-Game-Token`**.

| Response status | Behaviour |
| --- | --- |
| `429` | Warns about going too fast. |
| `401` / `419` on room routes | Only drops the game token. |
| `401` / `419` elsewhere (except login/register/guest) | Closes the local session. |

`getCsrfCookie()` requests `/sanctum/csrf-cookie` before sensitive operations.

---

## Real time (WebSockets)

[`src/echo.ts`](src/echo.ts) configures Echo with the `reverb` broadcaster; channel authorisation reuses the Axios instance.

| Channel | Hook | Events | Does |
| --- | --- | --- | --- |
| `lobby` | `useLobbySockets` | `RoomListUpdated` | Reloads the list. |
| `room.{id}` (waiting) | `useRoomSockets` | `RoomStateUpdated`, `GameStarted` | Reloads, detects kicks, goes to `/game/:id`. |
| `room.{id}` (match) | `useGameSockets` | `RoomStateUpdated` + presence | Notifications, achievements and **resync**. |
| `users.{id}` | `useGameSockets` | `GameFinalized` | XP summary. |

**Sync pattern:** the event only signals. The client waits 100 ms (to group bursts) and calls `/sync`. It skips the call when the event comes from its own move, whose response already carries the board: the ID sent in `X-Action-Id` comes back as `action_id` ([`liveSync.ts`](src/store/game/liveSync.ts)).

```mermaid
flowchart LR
    E["RoomStateUpdated<br/>event"] --> H["useGameSockets<br/>waits 100 ms"]
    H --> S["POST /sync"]
    S --> Z["useGameStore<br/>applyGameData"]
    Z --> UI["Board components"]
```

**Presence:** when a player leaves the channel, the others call `report-disconnect`. Closing the tab sends a `sendBeacon` to `/leave`.

---

## Main flows

- **Session:** `useSessionGuard` validates local session traces (or an OAuth return) with `GET /me`.
- **Entering a room:** `GlobalRoomManager` shows the password modal, guest name modal, waiting room or "match in progress" banner; `useRoomSession` maps API errors to pages.
- **Match:** `useLiveGame` joins, syncs, listens to sockets and notifies on exit.
- **Orientation:** on upright phones `OrientationWarning` asks to rotate.

Server behaviour is described in [`docs/rooms.md`](../docs/rooms.md).

---

## Local storage

| Key | Contents |
| --- | --- |
| `game_token` | Match token. |
| `active_room_id` | Current room, to recover after reload. |
| `role_reveal_shown:{roomId}` | Avoids repeating the role reveal. |
| `death_modal_shown:{roomId}` | Avoids repeating the elimination modal. |
| `ajustes` | Volume, sounds and theme (`auto`, `claro` for light, `oscuro` for dark). |
| `userId`, `user`, `look`, `isGuest`, `role`, `socialAccounts`, `joinedAt`, `achievements` | Session cache (always validated with `/me`). |

> `localStorage` is only a convenience cache: real authentication is the server session cookie.

In `sessionStorage`, `intro-vista` stops the start-up animation from repeating during the session. To watch it again, delete that key and reload.

---

## Styling and design

- **Tailwind CSS 4** for utilities and **CSS Modules** for complex components.
- Handwritten **Kalam** font and a *bureaucratic-punk* look: notebook, paper, stamps and wood.
- **Light and dark themes:** colours live in `src/styles/temas.css`, one palette per theme. See below for how to choose them.
- The board is **landscape-first**.
- Accessibility: ARIA labels, focus trapping in modals, keyboard navigation.

### Choosing a colour

The script in `index.html` sets `data-tema="claro"` (light) or `"oscuro"` (dark) on `<html>` before the first paint, and `useTheme` keeps it up to date. Components never ask which theme is active: they use variables.

1. **Use a variable from `temas.css`**, or its Tailwind class (`text-tinta-2`, `bg-superficie`…, declared in `index.css`). Inks (`--ar-teal`, `--ar-sello`, `--ar-jefe`…) are for text and get lighter in the dark theme. For a background with white text use the matching fill (`--ar-relleno-teal`…).
2. **If only one component needs the colour**, declare a variable in its first rule and change it right after, in a `:root[data-tema="oscuro"] .class { … }` block.
3. **On a colour that never changes** (the yellow "your turn" sign, a card), use a fixed ink: `--ar-tinta-fija`, `--ar-negro` or `--ar-papel-fijo`.
4. **Drawings** are not redrawn: dim them with `filter: brightness()` or place them on light paper (`--ar-lamina`).
5. **Charts** cannot read CSS variables: their colours live in `chartTheme.ts`.

Check both themes at 1440 and 390 px. Minimum contrast: 4.5:1 for text and 3:1 for large text, icons and control borders.

---

## Build and deployment

`bun run build` creates `dist/` with manual code splitting. In production [`docker/Dockerfile.prod`](../docker/Dockerfile.prod) builds with Bun and serves with **Nginx** ([`docker/nginx.conf`](../docker/nginx.conf)): SPA fallback, `index.html` uncached and static assets cached for 6 months. See [`DEPLOYMENT.md`](../DEPLOYMENT.md).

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

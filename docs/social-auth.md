🌐 **English** · [Español](social-auth.es.md)

[⬅️ Back to the README](../README.md)

# Social sign-in

This document explains how signing in with **Google** and **Discord** works in Chaos Inc.: required configuration, the full OAuth flow, linking and unlinking accounts, and error handling.

**Reference source code**

| Piece | File |
| --- | --- |
| Controller (redirect, callback, unlink) | [`SocialAuthController`](../backend/app/Http/Controllers/Auth/SocialAuthController.php) |
| Business logic | [`SocialAuthService`](../backend/app/Services/Auth/SocialAuthService.php) |
| Model | [`SocialAccount`](../backend/app/Models/SocialAccount.php) and [`User`](../backend/app/Models/User.php) relations |
| OAuth routes | [`routes/web.php`](../backend/routes/web.php) |
| Unlink route | [`routes/api.php`](../backend/routes/api.php) |
| Configuration | [`config/services.php`](../backend/config/services.php), [`AppServiceProvider`](../backend/app/Providers/AppServiceProvider.php) |
| Migration | [`create_users_table`](../backend/database/migrations/0001_01_01_000000_create_users_table.php) (`social_accounts` table) |

---

## Table of contents

1. [Overview](#1-overview)
2. [Configuration](#2-configuration)
3. [Data model](#3-data-model)
4. [Endpoints](#4-endpoints)
5. [The sign-in flow](#5-the-sign-in-flow)
6. [Resolving the account: `findOrCreateUser`](#6-resolving-the-account-findorcreateuser)
7. [Linking an account to an existing profile](#7-linking-an-account-to-an-existing-profile)
8. [Unlinking an account](#8-unlinking-an-account)
9. [Error handling](#9-error-handling)
10. [The client side](#10-the-client-side)
11. [Security considerations and limitations](#11-security-considerations-and-limitations)

---

## 1. Overview

<p align="center">
  <img src="assets/login.png" alt="Sign-in with Google and Discord" width="820">
</p>

- Supported providers: **`google`** and **`discord`** (`ALLOWED_PROVIDERS` constant; anything else returns `404`). Google uses Laravel Socialite and Discord the community package `socialiteproviders/discord`.
- It is **session (cookie) authentication**, like password sign-in: after the OAuth flow the user is authenticated on the `web` guard and gets the session cookie. **No tokens are issued** to the frontend.
- One Chaos Inc. account can have **several sign-in methods** at once: password, Google and/or Discord. The identity is always the `users` record; social accounts are additional methods (`social_accounts`).
- OAuth routes live in `routes/web.php` (not in the API) because Socialite stores in the **session** the `state` parameter that protects the flow against CSRF.

---

## 2. Configuration

### 2.1 Environment variables (`backend/.env`)

| Variable | Description |
| --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google application credentials. |
| `GOOGLE_REDIRECT_URI` | Return URI. Defaults to `${APP_URL}/auth/google/callback`. |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Discord application credentials. |
| `DISCORD_REDIRECT_URI` | Defaults to `${APP_URL}/auth/discord/callback`. |
| `APP_URL` | Public URL of the **backend** (e.g. `http://localhost:8000` or `https://api.mydomain.com`). |
| `FRONTEND_URL` | Frontend URL: destination of every final redirect. |
| `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS` | Must include the real domain in production so the session cookie works. |

Keys are read from `config/services.php`. The Discord provider is registered in `AppServiceProvider` through the `SocialiteWasCalled` event.

### 2.2 Registering the OAuth applications

1. **Google** — [Google Cloud Console](https://console.cloud.google.com) → *APIs & Services* → *Credentials* → create an **OAuth client ID** of type *Web application*. Under *Authorised redirect URIs* add `{APP_URL}/auth/google/callback`.
2. **Discord** — [Discord Developer Portal](https://discord.com/developers/applications) → create an application → *OAuth2*. Under *Redirects* add `{APP_URL}/auth/discord/callback`.

> The URI registered with the provider must match `*_REDIRECT_URI` **exactly**, including scheme (`http`/`https`) and port.

### 2.3 Requested scopes

- **Google:** Socialite defaults (identity, name, email and picture).
- **Discord:** `identify` and `email`, requested explicitly by the controller.

### 2.4 Domain and cookie requirement

The **backend** receives the callback and starts the session there. For the browser to send that cookie from the frontend, both must be on the **same site** (for example `localhost:5173` and `localhost:8000` in development, or `mydomain.com` and `api.mydomain.com` in production) and the domain must be listed in `SANCTUM_STATEFUL_DOMAINS`. CORS must also allow the frontend origin with credentials.

---

## 3. Data model

### `social_accounts` table

| Column | Description |
| --- | --- |
| `id` | Primary key. |
| `user_id` | FK → `users.id` (`ON DELETE CASCADE`). |
| `provider_name` | `google` or `discord`. |
| `provider_id` | User ID **at the provider** (immutable; the real identity key). |
| `provider_avatar` | URL of the provider profile picture (optional). |
| `created_at`, `updated_at` | Timestamps. |

Constraints and indexes:

| Constraint | Effect |
| --- | --- |
| `UNIQUE (user_id, provider_name)` | A user can link only **one** Google and **one** Discord account. |
| `UNIQUE (provider_name, provider_id)` | A Google/Discord account can be linked to only **one** Chaos Inc. user. |
| `INDEX (provider_name)` | Speeds up admin panel statistics. |

### Changes in `users` that make it possible

- `password` is **nullable**: an account created only with Google/Discord has no password.
- `email` is nullable and unique. If the provider gives no email, a fake one is generated (see [6](#6-resolving-the-account-findorcreateuser)).

### How the API exposes it

[`UserResource`](../backend/app/Http/Resources/UserResource.php) includes:

- `hasPassword` (boolean): whether the user has their own password. The client uses it to know if the last sign-in method can be unlinked.
- `socialAccounts`: list of `{ provider, avatar }`. Only loaded in `GET /users/{user}` when the requester is **that user or an admin**. `GET /me` does not include it.

---

## 4. Endpoints

| Method and route | Access | Description |
| --- | --- | --- |
| `GET /auth/{provider}/redirect` | Public | Starts the flow: redirects to the provider's authorisation screen. Accepts `?return_to=/path`. |
| `GET /auth/{provider}/callback` | Public | Receives the user back, resolves the account, starts the session and redirects to the frontend. |
| `DELETE /api/v1/users/{user}/social/{provider}` | Authenticated (that user or an admin) | Unlinks a social account. Optional body: `{ "password": "…" }`. |

OAuth routes **have no `/api/v1` prefix** (they are in `web.php`): `http://localhost:8000/auth/google/redirect`, etc.

---

## 5. The sign-in flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as React frontend
    participant B as Laravel backend
    participant P as Provider (Google or Discord)

    U->>F: clicks "Google" or "Discord"
    F->>B: navigates to /auth/{provider}/redirect?return_to=/path
    B->>B: stores oauth_return_to in the session
    B-->>U: 302 to the provider's authorisation screen
    U->>P: signs in and grants permissions
    P-->>U: 302 to /auth/{provider}/callback?code=…&state=…
    U->>B: GET /auth/{provider}/callback
    B->>P: exchanges the code for the user data
    B->>B: SocialAuthService.findOrCreateUser
    B->>B: login on the web guard (remember) and regenerate the session
    B-->>U: 302 to FRONTEND_URL/path?login=success
    U->>F: loads the SPA
    F->>B: GET /api/v1/me (with the session cookie)
    B-->>F: user data
```

### Step by step

**1. Redirect** (`redirect`)

- Provider not allowed → `404`.
- If `return_to` is present it is stored in the session (`oauth_return_to`).
- For Discord the `identify` and `email` scopes are added.
- The provider redirect is returned (Socialite generates the `state` and stores it in the session).

**2. Callback**

- The provider user is obtained with `Socialite::driver($provider)->user()`. On failure (user cancelled, invalid `state`, provider error…) the error is logged and the user goes to `/social-error?error=oauth_failed`.
- It checks whether **a session is already active** (`Auth::guard('web')->user()`): that tells *signing in* apart from *linking to an existing profile*.
- `SocialAuthService::findOrCreateUser` resolves (or creates) the user. On failure the cause becomes an error code (see [9](#9-error-handling)).
- On success: `Auth::guard('web')->login($user, remember: true)` and `session()->regenerate()` (prevents session fixation).
- `oauth_return_to` is read back (default `/`) and the user is redirected to `{FRONTEND_URL}{return_to}?login=success`.

---

## 6. Resolving the account: `findOrCreateUser`

[`SocialAuthService::findOrCreateUser`](../backend/app/Services/Auth/SocialAuthService.php) receives the provider data, the provider name and the user with an active session (if any).

```mermaid
flowchart TD
    S["Provider data received"] --> L{"Is there an<br/>active session?"}
    L -->|"yes"| A1{"Does that social<br/>account exist?"}
    A1 -->|"belongs to someone else"| E1["Error: provider_taken"]
    A1 -->|"belongs to current user"| A2["Nothing new"]
    A1 -->|"does not exist"| A3["Link it to the current user"]
    L -->|"no"| B1{"Social account found by<br/>provider + provider_id?"}
    B1 -->|"yes"| B2["Refresh picture, return its user"]
    B1 -->|"no"| B3{"Does the provider<br/>give an email?"}
    B3 -->|"unverified"| E2["Error: email_unverified"]
    B3 -->|"verified and already in use"| E3["Error: account_exists"]
    B3 -->|"no email or free email"| B5["Create a new user and link"]
```

### Case A: there is a session (linking)

1. A `social_accounts` row with that `provider_name` + `provider_id` is searched.
2. If it exists and belongs to **another** user → `VND_ALREADY_LINKED_TO_OTHER` (becomes `provider_taken`).
3. If it does not exist, it is **linked** to the current user.
4. If the user had no profile picture, the provider's is used.
5. The **session user** is returned: identity does not change.

### Case B: no session (sign in or register)

1. **Known social account.** If `provider + provider_id` exists, `provider_avatar` is refreshed, the user's `avatar` is filled if empty and that user is returned.
2. **Email check.** If the provider gives an email, it must be **verified** (`email_verified` in Google, `verified` in Discord); otherwise `VND_EMAIL_NOT_VERIFIED`. If it already belongs to a user, `VND_ACCOUNT_EXISTS`: **an existing account is never linked just because the email matches**; you have to sign in and link it from your profile.
3. **New user.** Otherwise one is created (inside a **transaction**, so no orphan user is left if linking fails):

| Field | Value |
| --- | --- |
| `username` | Generated from the provider name (below). |
| `email` | The provider's, or `{provider}_{id}@oauth.noemail` if none. |
| `password` | `null`. |
| `role` | `user`. |
| `is_guest` | `false`. |
| `avatar` | The provider picture. |

Its first social account is linked too (`provider_name`, `provider_id`, `provider_avatar`).

### Username generation

`generateUsername` starts from the provider name (or nickname):

1. Spaces become `_` and everything other than `A-Z`, `a-z`, `0-9` or `_` is removed (`user` if nothing is left).
2. It is cut to **12 characters**.
3. If taken (case-insensitive), a `_N` suffix with the next free number is added (`Ana`, `Ana_2`, `Ana_3`…).

---

## 7. Linking an account to an existing profile

It is the same callback with **Case A**. From the profile the user clicks an unlinked provider; the client navigates to `/auth/{provider}/redirect`. Since the browser already has the session cookie, the callback links instead of signing in.

Possible rejections (all end in `/social-error`):

- The Google/Discord account **is already linked to another user** → `provider_taken`.
- The user **already has another account from that provider** (would violate `UNIQUE (user_id, provider_name)`) → `provider_taken`.

---

## 8. Unlinking an account

`DELETE /api/v1/users/{user}/social/{provider}` — optional body `{ "password": "…" }` (at least 8 characters).

**Authorisation:** `Gate::authorize('update', $user)` ([`UserPolicy`](../backend/app/Policies/UserPolicy.php)): only that user or an admin.

**Safety rule:** a user can never be left **without any sign-in method**. Inside a transaction:

```mermaid
flowchart TD
    D["Unlink request"] --> Q{"Has a password<br/>or more than one social account?"}
    Q -->|"yes"| OK["Delete the social account"]
    Q -->|"no: it is the last method"| P{"Was a password sent?"}
    P -->|"no"| R["428 PASSWORD_REQUIRED"]
    P -->|"yes"| S["Save the password (hashed)<br/>and delete the social account"]
```

| User situation | Result |
| --- | --- |
| Has a password | Unlinked directly (even if it is the last social account). |
| No password, **2** social accounts | One is unlinked; the other remains. |
| No password, **1** social account, no `password` sent | `428` with `{ "error_code": "PASSWORD_REQUIRED", "message": "…" }`. |
| No password, **1** social account, with `password` | The password is set and then the account is unlinked. |

Successful response (`200`):

```json
{
  "message": "Cuenta desvinculada correctamente.",
  "user": { "id": 12, "username": "Ana", "hasPassword": true, "socialAccounts": [ … ], … }
}
```

Any other internal failure answers `500`.

**After unlinking**, the user can sign in with email and password. Before having a password, the login form rejects the account with a message telling them to use the provider button (`AuthService::login`).

**Related admin tools**

- `PUT /users/{user}` accepts `unlinkGoogle` and `unlinkDiscord`, which remove the link **without** asking for a password (`UserService::updateUser`). The panel warns if the user has none.
- `POST /users/{user}/temp-password` (admin) generates a temporary password to recover a user's access.
- The analytics panel counts users per provider (`AnalyticsService::getSocialAuthStats`).

---

## 9. Error handling

Callback errors are not returned as JSON but **redirect to the frontend** at `/social-error?error={code}`, because the user got there by browser navigation.

| Code (`?error=`) | Cause | When |
| --- | --- | --- |
| `oauth_failed` | Failure talking to the provider, or a generic linking error. | User cancels, `state` mismatch, provider rejects, or an unexpected error. |
| `provider_taken` | The social credential belongs to another user, or the user already has an account from that provider. | `VND_ALREADY_LINKED_TO_OTHER` or a unique constraint violation on `social_accounts` (MySQL error `1062`). |
| `email_unverified` | The provider does not confirm the email is verified. | `VND_EMAIL_NOT_VERIFIED`, when registering with a new social account. |
| `account_exists` | A user with that email exists and there is no session. | `VND_ACCOUNT_EXISTS`. |
| `email_taken` | The email belongs to another independent account. | `users_email_unique` violation when creating the user (`1062`); only under race conditions or with deleted users. |

[`SocialLinkingErrorPage`](../frontend/src/pages/errors/SocialLinkingErrorPage.tsx) shows a message and a code for each case:

| `?error=` | Code shown | Meaning |
| --- | --- | --- |
| `email_taken` | `AUTH-409` | The email is already registered on another profile. |
| `provider_taken` | `AUTH-403` | This credential is already assigned to another user. |
| `email_unverified` | `AUTH-401` | Verify your email with Google or Discord and try again. |
| `account_exists` | `AUTH-412` | An account with this email exists. Sign in as you did the first time and link from your profile. |
| `oauth_failed` | `AUTH-502` | The external provider rejected the request. |
| other | `SYS-500` | Unexpected error while connecting accounts. |

<p align="center">
  <img src="assets/social-error.png" alt="Social sign-in error page" width="820">
</p>

Every error is logged (`Log::error`) with message, file and line.

---

## 10. The client side

| Responsibility | Frontend code |
| --- | --- |
| "Google" / "Discord" buttons on sign-in | `components/ui/Modals/AuthModal/LoginModal.tsx` |
| Buttons on registration | `components/ui/Modals/AuthModal/RegisterModal.tsx` |
| Buttons when entering a room without a session | `components/lobby/GuestNameModal.tsx` |
| Linked account badges in the profile | `components/profile/information/LinkedAccounts.tsx` |
| Link, unlink and password modal | `store/profile/profileStoreActions.ts` (`handleProviderClick`, `confirmUnlink`) and `components/profile/information/ProfileModals.tsx` |
| Flow return: read `?login=success` and load the session | `hooks/useSessionGuard.ts` |
| Error page | `pages/errors/SocialLinkingErrorPage.tsx` |

Behaviour details:

- **Sign in / register:** the client does a full navigation (`window.location.href`) to `{VITE_API_URL}/auth/{provider}/redirect?return_to={current path}`, so the user returns to where they were (for example, the room they wanted to join).
- **Linking from the profile:** navigates to `/auth/{provider}/redirect` **without** `return_to`, so it returns to the root (`/`).
- **On return** with `?login=success`, `useSessionGuard` cleans the URL and calls `GET /me`.
- **Unlinking:** opens a confirmation modal and calls `DELETE`. If the server answers `428` (or `403`), a second modal asks to **create a password** and retries with the `password` field.

---

## 11. Security considerations and limitations

**Existing protections**

- The OAuth **`state`** parameter, stored in the session, protects the flow against CSRF.
- The session is **regenerated** after sign-in (against session fixation).
- Identity is determined by **`provider_id`**, not email, and database unique constraints stop a social account from belonging to two users.
- **No automatic linking by email.** A social account is only linked to an existing user from their profile, while signed in. Guests cannot change their email either.
- A user can never be left without a sign-in method: unlinking the last one requires a password.
- Unlinking is protected by a policy (owner or admin only).

**Worth knowing**

- **No password, no email sign-in.** Accounts created with Google/Discord have no password (`null`); until one is set they can only use their provider.
- **Adding providers.** A new provider must be added to `ALLOWED_PROVIDERS`, `config/services.php`, the environment variables and, if it comes from `socialiteproviders`, registered in `AppServiceProvider`.

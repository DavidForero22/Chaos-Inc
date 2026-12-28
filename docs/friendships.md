🌐 **English** · [Español](friendships.es.md)

[⬅️ Back to the README](../README.md)

# Friend system

This document describes how friendships work in Chaos Resources: the data model, the lifecycle of a request, the endpoints, the business rules and how the frontend consumes them.

**Reference source code**

| Piece | File |
| --- | --- |
| Controller | [`FriendshipController`](../backend/app/Http/Controllers/Auth/FriendshipController.php) |
| Business logic | [`FriendshipService`](../backend/app/Services/Auth/FriendshipService.php) |
| Models | [`Friendship`](../backend/app/Models/Friendship.php), [`User`](../backend/app/Models/User.php) (relations and helpers) |
| Request response | [`FriendRequestResource`](../backend/app/Http/Resources/FriendRequestResource.php) |
| Migration | [`2026_05_18_011329_friendships.php`](../backend/database/migrations/2026_05_18_011329_friendships.php) |
| Routes | [`routes/api.php`](../backend/routes/api.php) (`friends` group) |

---

## Table of contents

1. [Overview](#1-overview)
2. [Data model](#2-data-model)
3. [Lifecycle of a relationship](#3-lifecycle-of-a-relationship)
4. [Endpoint reference](#4-endpoint-reference)
5. [Business rules](#5-business-rules)
6. [Response format](#6-response-format)
7. [The client side](#7-the-client-side)
8. [Considerations and limitations](#8-considerations-and-limitations)

---

## 1. Overview

A friendship is a **two-way, confirmed** relationship: one user sends a request and the other must accept it. Once accepted, both see each other as friends.

<p align="center">
  <img src="assets/friends.png" alt="Friend list in the profile" width="820">
</p>

- It is handled entirely in **MySQL** (`friendships` table); Redis is not used.
- Whoever receives a request **is told at once** (`InboxChanged` event): a card with a sound, and it stays in the [inbox](rooms.md#48-inviting-friends). The other lists are requested again after each action.
- Every route requires authentication (`auth:sanctum`) and is under the `api` rate limiter (50 requests/minute).
- The friendship interface lives in the **user profile**; received requests can also be answered from the inbox.

---

## 2. Data model

### `friendships` table

| Column | Type | Description |
| --- | --- | --- |
| `id` | bigint | Primary key. |
| `sender_id` | FK → `users.id` | Who sends the request. `ON DELETE CASCADE`. |
| `receiver_id` | FK → `users.id` | Who receives it. `ON DELETE CASCADE`. |
| `status` | enum | `pending` (default) or `accepted`. |
| `created_at`, `updated_at` | timestamps | |

There is a unique constraint on `(sender_id, receiver_id)`: a user cannot send two requests to the same person.

```mermaid
erDiagram
    USERS ||--o{ FRIENDSHIPS : "sends (sender_id)"
    USERS ||--o{ FRIENDSHIPS : "receives (receiver_id)"
    FRIENDSHIPS {
        bigint id PK
        bigint sender_id FK
        bigint receiver_id FK
        enum status "pending, accepted"
        timestamp created_at
        timestamp updated_at
    }
```

### Relations in the `User` model

The relationship is stored **in one direction only** (who sent and who received), so the `User` model rebuilds it with two relations and merges them:

| Member | Description |
| --- | --- |
| `friendsOfMine()` | Friends whose request **I sent** and was accepted. |
| `friendOf()` | Friends who **sent me** a request that I accepted. |
| `getFriends()` | Merges both collections (`merge` + `unique('id')`). Both relations must be loaded. |
| `sentFriendRequests()` / `receivedFriendRequests()` | `friendships` rows sent / received. |
| `friendshipWith(User $user)` | Finds the row between two users **in either direction**. The basis of the service checks. |

---

## 3. Lifecycle of a relationship

Two users can only be in three situations: **no relationship**, **pending** or **accepted**. There are no "rejected" or "blocked" states: rejecting, cancelling or removing **deletes the row**.

```mermaid
stateDiagram-v2
    [*] --> pending: sendRequest (A to B)
    pending --> accepted: accept (B only)
    pending --> [*]: reject (B only)
    pending --> [*]: cancel (A only)
    pending --> [*]: remove (A or B)
    accepted --> [*]: remove (A or B)
```

```mermaid
sequenceDiagram
    participant A as User A
    participant API as API
    participant DB as MySQL
    participant B as User B

    A->>API: POST /friends/{B}/request
    API->>DB: INSERT friendships (A, B, pending)
    API-->>A: 201 with the request
    B->>API: GET /friends/pending
    API-->>B: received requests, including A's
    B->>API: POST /friends/{A}/accept
    API->>DB: UPDATE status = accepted
    API-->>B: 200 with the relationship
    A->>API: GET /friends
    API-->>A: friend list, including B
```

---

## 4. Endpoint reference

Prefix `/api/v1/friends`. Routes with `{user}` take the **other user's ID** (Laravel's route model binding resolves it; if it does not exist or is archived, the answer is `404`).

| Method and route | Who | Description | Success |
| --- | --- | --- | --- |
| `GET /friends` | Authenticated | List of **confirmed friends**. | `200` with `data` (friends). |
| `GET /friends/pending` | Authenticated | **Received** pending requests. | `200` with `data` (requests). |
| `GET /friends/sent` | Authenticated | **Sent** pending requests. | `200` with `data` (requests). |
| `POST /friends/{user}/request` | Authenticated | Sends a request to `{user}`. | `201` with `data` (new relationship). |
| `POST /friends/{user}/accept` | **Receiver** | Accepts the request from `{user}`. | `200` with `data`. |
| `POST /friends/{user}/reject` | **Receiver** | Rejects the request from `{user}`. | `200` with `data: null`. |
| `POST /friends/{user}/cancel` | **Sender** | Cancels the pending request sent to `{user}`. | `200` with `message`. |
| `DELETE /friends/{user}` | Either of the two | Removes the friendship or pending request with `{user}`. | `200` with `message`. |

The endpoints take no body; everything travels in the URL and the session.

### Errors

Every business error answers with `{ "message": "…" }` (messages are in Spanish):

| Situation | Endpoint | HTTP | Meaning |
| --- | --- | :---: | --- |
| Sending a request to yourself | `request` | 422 | Not allowed. |
| Already friends | `request` | 409 | You are already friends. |
| A pending request already exists (either direction) | `request` | 409 | Pending request exists. |
| No pending request from that user | `accept`, `reject` | 404 | Request not found. |
| No relationship at all | `DELETE` | 404 | No relationship with this user. |
| Cancelling a request to yourself | `cancel` | 422 | Not allowed. |
| No pending request sent to that user | `cancel` | 404 | Nothing to cancel. |
| Missing or archived user | all with `{user}` | 404 | — |
| No session | all | 401 | — |
| Too many requests | all | 429 | — |

---

## 5. Business rules

[`FriendshipService`](../backend/app/Services/Auth/FriendshipService.php) holds the rules; the controller only translates the result to HTTP.

**Sending a request (`sendRequest`)**

1. You cannot send one to yourself.
2. An existing relationship is searched **in both directions** (`friendshipWith`). If found, the request is refused: `accepted` → already friends, `pending` → request already pending.
3. Otherwise a `pending` row is created.

> **There is no automatic acceptance.** If B had already sent A a request and A tries to send one to B, A gets `409` and must accept the incoming one.

**Accepting (`acceptRequest`)** — the authenticated user is the **receiver**. It looks for `sender = {user}`, `receiver = me`, `pending`; `404` if missing. The status becomes `accepted`.

**Rejecting (`rejectRequest`)** — like accepting, but it **deletes** the row. The sender can try again later, since nothing is recorded.

**Cancelling (`cancelRequest`)** — the authenticated user is the **sender**. Only works while `pending`; deletes the row.

**Removing (`removeFriend`)** — finds the relationship in either direction and deletes it, whatever its state. It works to **remove a friend** as well as to cancel a request (or reject it, if the receiver does it).

**Who sees what**

- `GET /friends` returns the union of `friendsOfMine` and `friendOf`.
- `GET /friends/pending` filters by `receiver = me` and `pending`; `GET /friends/sent` by `sender = me` and `pending`.
- **Any user's friend list is public** to other authenticated users: `GET /users/{user}` loads both relations and `UserResource` includes `friends` (id, name, character and XP).

---

## 6. Response format

### Friend (`GET /friends`)

```json
{
  "data": [
    { "id": 7, "username": "Ana", "look": { "gender": "mujer", "head": "pera", … }, "totalXp": 1240 }
  ]
}
```

### Request (`GET /friends/pending` and `GET /friends/sent`)

[`FriendRequestResource`](../backend/app/Http/Resources/FriendRequestResource.php) works out who "the other one" is, so `user` is always the **other person**.

```json
{
  "data": [
    {
      "id": 31,
      "status": "pending",
      "createdAt": "2026-06-01T10:15:00+00:00",
      "direction": "received",
      "user": { "id": 7, "username": "Ana", "look": { "gender": "mujer", "head": "pera", … }, "totalXp": 1240 }
    }
  ]
}
```

`direction` is `received` when the authenticated user is the receiver, and `sent` when they are the sender.

### Created or accepted relationship (`request`, `accept`)

The `Friendship` model is returned as is:

```json
{ "data": { "id": 31, "sender_id": 12, "receiver_id": 7, "status": "pending",
            "created_at": "…", "updated_at": "…" } }
```

---

## 7. The client side

| Responsibility | Frontend code |
| --- | --- |
| Profile actions with toasts and reloads | `store/profile/profileStoreActions.ts` |
| **Friends** tab: received and sent requests, search and list | `components/profile/information/FriendList.tsx` |
| "Send request", "accept" and "remove" buttons on someone else's profile | `components/profile/information/ProfileHeader.tsx` and `ProfileModals.tsx` |
| My friends, to know whether the person I visit already is one | `store/auth/useFriendsStore.ts`, through `hooks/auth/useFriends.ts` |
| Types (`FriendSummary`, `FriendRequest`) | `types/user.ts` |

Relevant behaviour:

- After each action the affected lists are **reloaded** (no live updates): sending, rejecting and cancelling reload the requests; accepting reloads the requests and the profile; removing reloads the profile.
- On **your own profile**, received and sent requests load together. The number of received ones is shown on the **Friends** tab.
- On **another user's profile**, your own friend list is loaded to decide between "Send request" and "Remove friend".
- **"Cancel"** on a sent request uses `POST /friends/{user}/cancel` (`cancelRequest`).
- **Guests do not take part** in practice: their profile is a reduced view (`GuestProfileView`) and a guest's public profile is not accessible, so the interface offers no friendships with them. The server rejects them too (`403`).

<p align="center">
  <img src="assets/friend-requests.gif" alt="Friend request inbox" width="820">
</p>

---

## 8. Considerations and limitations

- **Only the receiver is told.** The sender does not see an accepted request until they reload their profile. Cancelling and sending again does not alert anyone for 10 minutes.
- **Your friends can see whether you are online, in a room or playing** when they go to invite you ([`FriendPresence`](../backend/app/Support/FriendPresence.php)).
- **No user blocking and no limits** on friends or requests; lists are not paginated.
- **Deleted users.** When an account is deleted (anonymised and soft-deleted, as happens with expired guests) **its `friendships` rows are removed** (`AccountAnonymizer`), since `ON DELETE CASCADE` would only act on a physical delete.

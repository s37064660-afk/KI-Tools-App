---
name: Chat history persistence (ki-chat)
description: How per-user chat history is synced between localStorage and the server, and why the local cache key is user-scoped.
---

# Chat history persistence

Server is the source of truth for chat history (table keyed by userId, upsert on save). The browser keeps a localStorage cache for instant load / offline.

## Local cache key MUST be user-scoped
The localStorage key is `ki-chat-messages:${userId}`, where userId is read from the JWT payload (base64-decode of the middle segment, no verification needed — it's only for keying).

**Why:** A single global cache key leaks one user's chat to the next user on a shared device. This happens because the initial server fetch only *replaces* messages when the server returns a non-empty list — so if user B's server history is empty, they would otherwise see user A's leftover local cache. Per-user keys eliminate this regardless of logout cleanliness.

**How to apply:** Any new localStorage that holds user data in this app must be scoped the same way. Clear the scoped key on logout.

## Initial sync must be deterministic
On mount, after the GET completes: if server has messages → adopt them; if server is empty but local cache is non-empty → immediately PUT the local messages up. Do NOT rely on a later `messages` change to trigger the debounced save — if the user logs in and changes nothing, a `syncReadyRef`-gated save effect never fires and local-only history would be lost on logout (which clears the cache).

---
name: In-chat image/video intent detection (ki-chat)
description: How free-text messages are routed to image or video generation vs normal chat, and the false-positive trap to avoid.
---

# In-chat media intent detection

The chat detects generation intent from the user's free text and routes to image or video generation instead of the chat API. Video is checked BEFORE image in handleSend.

## The false-positive trap
Loose "directPhrase" patterns without a generation verb swallow normal conversation. Example: a phrase like `film von` matched "Kennst du den Film von Nolan?" and wrongly triggered video generation.

**Why:** Passive/topic mentions of a media noun ("Film", "Video") are common in normal chat. Matching the noun alone — or a noun+preposition phrase — is not intent.

**How to apply:** Only trigger generation when there is a clear *creation* signal: either (media-noun AND a generation verb like erstelle/mach/generiere/dreh/create/make) OR an explicit imperative phrase that pairs the verb with the noun ("mach ein video", "video generieren", "create a video"). Never trigger on a bare noun+preposition. `\b` word boundaries matter: `\bfilm\b` must NOT match "filmprojekt", so "mach ein bild für mein filmprojekt" correctly stays an image request. Keep a quick truth-table test when editing these regexes (pure video, pure image, passive film/video question, mixed sentence).

---
name: External free AI/media APIs (Luna.hack)
description: Which free third-party APIs work vs. are dead for chat, TTS, and image/video in the KI chat app
---

# External free APIs used by the KI chat app

## TTS (text-to-speech)
- **StreamElements** (`api.streamelements.com/kappa/v2/speech`) is DEAD — now returns 401 (requires auth). Do not use.
- **Pollinations audio** (`text.pollinations.ai/<text>?model=openai-audio`) was unreliable (502 observed). Not dependable.
- **Decision:** use the browser-native Web Speech API (`speechSynthesis`) as the primary TTS. It is free, offline, no external dependency.
  - **Why:** all hosted free TTS endpoints were down/auth-gated.
  - **How to apply:** preload voices into a ref on mount via the `voiceschanged` event; call `speechSynthesis.speak()` SYNCHRONOUSLY inside the click handler. Do NOT wrap `speak()` in a promise (`loadVoices().then(...)`) — on mobile that loses the user-gesture context and the browser silently refuses to speak. Add a pause/resume keepAlive interval (~10s) so Chrome doesn't cut off long utterances, and clear it on unmount.

## Image generation
- **Pollinations image** (`image.pollinations.ai/prompt/<text>`) works. Default model produces low-quality/old-looking results.
- **Use `model=flux&enhance=true`** plus quality keywords for modern, high-quality images. Flux confirmed working (HTTP 200, real JPEG).

## Text chat
- **OpenRouter** free models are slow/unreliable; some model IDs 404 (e.g. `meta-llama/llama-4-maverick:free` does not exist).
- **Decision:** run OpenRouter cascade and Pollinations text (`text.pollinations.ai`) concurrently via `Promise.any`; first success wins.
  - **Why:** sequential per-model timeouts caused ~2min loading spinners.

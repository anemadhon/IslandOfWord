---
description: Project-specific rules and service conventions for IslandOfWord (Pulau Kata)
---

# IslandOfWord (Pulau Kata) — Project Agent Rules

## 1. Local Services ("jalankan service" / "matikan service")
- Whenever the user says **"jalankan service"** (or asks to run the app), start **all 4 services** together (2 shared platform services + 2 IslandOfWord services):
  1. **Shared Identity Service** (`../edtech-identity-service/`, Go) on port **`8786`** with `PAIR_BASE_URL=http://localhost:3000/pair` and `AUDIO_SERVICE_URL=http://127.0.0.1:8788`.
  2. **Shared Audio Service** (`../edtech-audio-service/`, Python FastAPI) on port **`8788`** (`http://127.0.0.1:8788`, health: `/health`).
  3. **API Service** (`services/api/`, Rust Axum + Repository Pattern + Adaptive Mastery Engine) on port **`4000`** (`PORT=4000`, `STORAGE_BACKEND=json`, `IDENTITY_SERVICE_URL=http://127.0.0.1:8786`, health: `/api/v1/health`, `/ready`).
  4. **Web Frontend** (`apps/web/`, Next.js 15 standalone-ready) on port **`3000`** (`BACKEND_INTERNAL_URL=http://127.0.0.1:4000`, `AUDIO_SERVICE_URL=http://127.0.0.1:8788`, `IDENTITY_SERVICE_URL=http://127.0.0.1:8786`, `-H 0.0.0.0 -p 3000`).
- Whenever the user says **"matikan service"**, stop all running services cleanly.
- Do **not** start background services unless the user asks.

## 2. Mascot & Design Sync (`design/`)
- Keep mascot **Tutu** consistent across all 5 standard expressions (`happy`, `curious`, `encourage`, `celebrate`, `sleepy` for Gentle Exit).
- Whenever UI or mascot changes are made in code, keep `design/pulau-kata.figcraft` and/or `design/tutu-mascot.figcraft` synced (or document changes cleanly).

## 3. Curriculum & Audio Conventions
- Follow the 100% **decodable** Phonics + Syllable progression in `packages/curriculum/` (separate visually confusing letter pairs like `b`/`d`, `p`/`q`, `m`/`n`).
- Indonesian voice playback uses a **hybrid engine** in `apps/web/src/lib/audio.ts`: pre-recorded phonics clips in `apps/web/public/audio/id/*.m4a` for instant core letter/syllable sounds + shared Neural TTS (`edtech-audio-service` `:8788`, proxied via `/api/v1/tts` with `app=islandofword`) for sentences, facts, child greetings, and stories, with persistent unlocked `HTMLAudioElement`, 7.5s timeout, hardened Web Speech API fallback, and Web Audio SFX.

## 4. Pre-Commit Verification Commands
- **API Service**: `cargo test --manifest-path services/api/Cargo.toml`
- **Web Frontend**: `cd apps/web && npx tsc --noEmit`

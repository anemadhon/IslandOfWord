---
description: Project-specific rules and service conventions for IslandOfWord (Pulau Kata)
---

# IslandOfWord (Pulau Kata) — Project Agent Rules

## 1. Local Services ("jalankan service" / "matikan service")
- Whenever the user says **"jalankan service"** (or asks to run the app), start **both active services** together:
  1. **API Service** (`services/api/`, Rust Axum + Adaptive Mastery Engine) on port **`4000`** (`http://127.0.0.1:4000`, health: `/api/v1/health`).
  2. **Web Frontend** (`apps/web/`, Next.js 15) on port **`3000`** (`NEXT_PUBLIC_API_URL=http://127.0.0.1:4000`, `-H 0.0.0.0 -p 3000`).
- Whenever the user says **"matikan service"**, stop all running services cleanly.
- Do **not** start background services unless the user asks.

## 2. Mascot & Design Sync (`design/`)
- Keep mascot **Tutu** consistent across all 5 standard expressions (`happy`, `curious`, `encourage`, `celebrate`, `sleepy` for Gentle Exit).
- Whenever UI or mascot changes are made in code, keep `design/pulau-kata.figcraft` and/or `design/tutu-mascot.figcraft` synced (or document changes cleanly).

## 3. Curriculum & Audio Conventions
- Follow the 100% **decodable** Phonics + Syllable progression in `packages/curriculum/` (separate visually confusing letter pairs like `b`/`d`, `p`/`q`, `m`/`n`).
- Indonesian voice playback uses pre-recorded clips in `apps/web/public/audio/id/*.m4a` with hardened Web Speech API fallback and Web Audio SFX in `apps/web/src/lib/audio.ts`.

## 4. Pre-Commit Verification Commands
- **API Service**: `cargo test --manifest-path services/api/Cargo.toml`
- **Web Frontend**: `cd apps/web && npx tsc --noEmit`

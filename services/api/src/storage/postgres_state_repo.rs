use sqlx::{postgres::PgPoolOptions, PgPool, Row};
use std::collections::{HashMap, HashSet};
use std::path::Path;

use crate::domain::adaptive::SymbolStats;
use crate::models::{new_default_profile, ChildProfile, PlacedSticker, StoreData};
use crate::storage::state_repo::{RepoFuture, StateRepository};

const SCHEMA_SQL: &str = include_str!("../../migrations/001_islandofword_schema.sql");

/// PostgreSQL implementation of `StateRepository` using the isolated `islandofword` schema:
/// - `islandofword.child_state` (slim app-specific state; `daily_limit_minutes` lives in `identity.children`)
/// - `islandofword.lesson_progress`
/// - `islandofword.symbol_stats` (with partial index for `< 75%` needs-practice mastery)
/// - `islandofword.unlocked_stickers`
/// - `islandofword.placed_stickers` (Composite PK `(child_id, uid)` + FK to `unlocked_stickers`)
pub struct PostgresStateRepository {
    pool: PgPool,
    ephemeral: bool,
}

impl PostgresStateRepository {
    pub async fn connect(
        database_url: &str,
        import_json_path: Option<&Path>,
        ephemeral: bool,
    ) -> Result<Self, String> {
        let pool = PgPoolOptions::new()
            .max_connections(10)
            .connect(database_url)
            .await
            .map_err(|e| format!("Failed to connect to PostgreSQL: {e}"))?;

        sqlx::raw_sql(SCHEMA_SQL)
            .execute(&pool)
            .await
            .map_err(|e| format!("Failed to run islandofword schema migrations: {e}"))?;

        let repo = Self { pool, ephemeral };

        let import_enabled = std::env::var("IMPORT_JSON_ON_EMPTY")
            .map(|v| !matches!(v.trim().to_ascii_lowercase().as_str(), "false" | "0" | "no"))
            .unwrap_or(true);
        if import_enabled {
            if let Some(json_path) = import_json_path {
                let _ = repo.import_json_if_empty(json_path).await;
            }
        }

        Ok(repo)
    }

    async fn import_json_if_empty(&self, json_path: &Path) -> Result<(), String> {
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM islandofword.child_state")
            .fetch_one(&self.pool)
            .await
            .map_err(|e| e.to_string())?;
        if count > 0 || !json_path.exists() {
            return Ok(());
        }
        let raw = std::fs::read_to_string(json_path).map_err(|e| e.to_string())?;
        if raw.trim().is_empty() {
            return Ok(());
        }
        let parsed: StoreData = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
        self.save_internal(&parsed).await?;
        println!(
            "Imported legacy IslandOfWord JSON state ({} profiles) into PostgreSQL",
            parsed.profiles.len()
        );
        Ok(())
    }

    async fn load_internal(&self) -> Result<StoreData, String> {
        let mut store = StoreData::default();

        let state_rows = sqlx::query(
            r#"
            SELECT child_id, active_island, last_offline_tip, profile_fallback_cache
            FROM islandofword.child_state
            ORDER BY created_at ASC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| format!("Failed to query islandofword.child_state: {e}"))?;

        for row in state_rows {
            let child_id: String = row.get("child_id");
            let active_island: String = row.get("active_island");
            let last_offline_tip: String = row.get("last_offline_tip");
            let fallback: Option<serde_json::Value> = row.get("profile_fallback_cache");

            let mut profile = fallback
                .and_then(|v| serde_json::from_value::<ChildProfile>(v).ok())
                .unwrap_or_else(|| {
                    new_default_profile(
                        child_id.clone(),
                        "Penjelajah".to_string(),
                        "turtle".to_string(),
                        "4-5".to_string(),
                        5,
                        "girl".to_string(),
                        "id".to_string(),
                        "id".to_string(),
                        15,
                    )
                });
            profile.id = child_id.clone();
            profile.active_island = active_island;
            profile.last_offline_tip = last_offline_tip;
            profile.completed_lessons = HashMap::new();
            profile.symbol_stats = HashMap::new();
            profile.unlocked_stickers = Vec::new();
            profile.placed_stickers = Vec::new();
            store.profiles.insert(child_id, profile);
        }

        let lesson_rows = sqlx::query(
            r#"
            SELECT child_id, lesson_id, stars
            FROM islandofword.lesson_progress
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| format!("Failed to query islandofword.lesson_progress: {e}"))?;
        for row in lesson_rows {
            let child_id: String = row.get("child_id");
            let lesson_id: String = row.get("lesson_id");
            let stars: i16 = row.get("stars");
            if let Some(p) = store.profiles.get_mut(&child_id) {
                p.completed_lessons
                    .insert(lesson_id, stars.clamp(1, 3) as u8);
            }
        }

        let sym_rows = sqlx::query(
            r#"
            SELECT child_id, symbol, correct_count, incorrect_count
            FROM islandofword.symbol_stats
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| format!("Failed to query islandofword.symbol_stats: {e}"))?;
        for row in sym_rows {
            let child_id: String = row.get("child_id");
            let symbol: String = row.get("symbol");
            let correct: i32 = row.get("correct_count");
            let incorrect: i32 = row.get("incorrect_count");
            if let Some(p) = store.profiles.get_mut(&child_id) {
                p.symbol_stats.insert(
                    symbol,
                    SymbolStats {
                        correct: correct.max(0) as u32,
                        incorrect: incorrect.max(0) as u32,
                    },
                );
            }
        }

        let unlock_rows = sqlx::query(
            r#"
            SELECT child_id, sticker_id
            FROM islandofword.unlocked_stickers
            ORDER BY unlocked_at ASC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| format!("Failed to query islandofword.unlocked_stickers: {e}"))?;
        for row in unlock_rows {
            let child_id: String = row.get("child_id");
            let sticker_id: String = row.get("sticker_id");
            if let Some(p) = store.profiles.get_mut(&child_id) {
                if !p.unlocked_stickers.contains(&sticker_id) {
                    p.unlocked_stickers.push(sticker_id);
                }
            }
        }

        let placed_rows = sqlx::query(
            r#"
            SELECT child_id, uid, sticker_id, pos_x, pos_y
            FROM islandofword.placed_stickers
            ORDER BY updated_at ASC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| format!("Failed to query islandofword.placed_stickers: {e}"))?;
        for row in placed_rows {
            let child_id: String = row.get("child_id");
            let uid: String = row.get("uid");
            let sticker_id: String = row.get("sticker_id");
            let pos_x: i16 = row.get("pos_x");
            let pos_y: i16 = row.get("pos_y");
            if let Some(p) = store.profiles.get_mut(&child_id) {
                p.placed_stickers.push(PlacedSticker {
                    uid,
                    id: sticker_id,
                    x: pos_x.clamp(0, 100) as u16,
                    y: pos_y.clamp(0, 100) as u16,
                });
            }
        }

        Ok(store)
    }

    async fn save_internal(&self, data: &StoreData) -> Result<(), String> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| format!("Failed to begin Postgres tx: {e}"))?;

        let keep_ids: Vec<String> = data.profiles.keys().cloned().collect();
        if keep_ids.is_empty() {
            sqlx::query("DELETE FROM islandofword.child_state")
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
        } else {
            sqlx::query("DELETE FROM islandofword.child_state WHERE NOT (child_id = ANY($1))")
                .bind(&keep_ids)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
        }

        for (child_id, profile) in &data.profiles {
            let active_island = match profile.active_island.as_str() {
                "pulau-1" | "pulau-2" | "pulau-3" | "pulau-4" => profile.active_island.as_str(),
                _ => "pulau-1",
            };
            let fallback_cache = serde_json::json!({
                "id": profile.id,
                "name": profile.name,
                "avatar_id": profile.avatar_id,
                "age_range": profile.age_range,
                "age_years": profile.age_years,
                "gender": profile.gender,
                "ui_locale": profile.ui_locale,
                "audio_mode": profile.audio_mode,
                "profile_completed": profile.profile_completed,
                "active_island": active_island,
                "screen_time_limit_min": profile.screen_time_limit_min,
                "completed_lessons": {},
                "unlocked_stickers": [],
                "placed_stickers": [],
                "symbol_stats": {},
                "last_offline_tip": profile.last_offline_tip,
            });

            sqlx::query(
                r#"
                INSERT INTO islandofword.child_state (
                    child_id, active_island, last_offline_tip, profile_fallback_cache, created_at, updated_at
                ) VALUES ($1, $2, $3, $4, NOW(), NOW())
                ON CONFLICT (child_id) DO UPDATE SET
                    active_island          = EXCLUDED.active_island,
                    last_offline_tip       = EXCLUDED.last_offline_tip,
                    profile_fallback_cache = EXCLUDED.profile_fallback_cache,
                    updated_at             = NOW()
                "#,
            )
            .bind(child_id)
            .bind(active_island)
            .bind(&profile.last_offline_tip)
            .bind(fallback_cache)
            .execute(&mut *tx)
            .await
            .map_err(|e| format!("Failed to upsert islandofword.child_state {child_id}: {e}"))?;

            // Sync lesson_progress
            if profile.completed_lessons.is_empty() {
                sqlx::query("DELETE FROM islandofword.lesson_progress WHERE child_id = $1")
                    .bind(child_id)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| e.to_string())?;
            } else {
                let keep_lessons: Vec<String> = profile.completed_lessons.keys().cloned().collect();
                sqlx::query(
                    "DELETE FROM islandofword.lesson_progress WHERE child_id = $1 AND NOT (lesson_id = ANY($2))",
                )
                .bind(child_id)
                .bind(&keep_lessons)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;

                for (lesson_id, stars) in &profile.completed_lessons {
                    sqlx::query(
                        r#"
                        INSERT INTO islandofword.lesson_progress (child_id, lesson_id, stars, completed_at, updated_at)
                        VALUES ($1, $2, $3, NOW(), NOW())
                        ON CONFLICT (child_id, lesson_id) DO UPDATE SET
                            stars      = GREATEST(islandofword.lesson_progress.stars, EXCLUDED.stars),
                            updated_at = NOW()
                        "#,
                    )
                    .bind(child_id)
                    .bind(lesson_id)
                    .bind((*stars).clamp(1, 3) as i16)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| format!("Failed to upsert lesson_progress {child_id}/{lesson_id}: {e}"))?;
                }
            }

            // Sync symbol_stats
            if profile.symbol_stats.is_empty() {
                sqlx::query("DELETE FROM islandofword.symbol_stats WHERE child_id = $1")
                    .bind(child_id)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| e.to_string())?;
            } else {
                let normalized_syms: Vec<(String, &SymbolStats)> = profile
                    .symbol_stats
                    .iter()
                    .map(|(k, v)| (k.trim().to_lowercase(), v))
                    .filter(|(k, _)| !k.is_empty())
                    .collect();
                let keep_syms: Vec<String> = normalized_syms.iter().map(|(k, _)| k.clone()).collect();
                sqlx::query(
                    "DELETE FROM islandofword.symbol_stats WHERE child_id = $1 AND NOT (symbol = ANY($2))",
                )
                .bind(child_id)
                .bind(&keep_syms)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;

                for (sym, st) in normalized_syms {
                    sqlx::query(
                        r#"
                        INSERT INTO islandofword.symbol_stats (child_id, symbol, correct_count, incorrect_count, updated_at)
                        VALUES ($1, $2, $3, $4, NOW())
                        ON CONFLICT (child_id, symbol) DO UPDATE SET
                            correct_count   = EXCLUDED.correct_count,
                            incorrect_count = EXCLUDED.incorrect_count,
                            updated_at      = NOW()
                        "#,
                    )
                    .bind(child_id)
                    .bind(&sym)
                    .bind(st.correct as i32)
                    .bind(st.incorrect as i32)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| format!("Failed to upsert symbol_stats {child_id}/{sym}: {e}"))?;
                }
            }

            // Ensure every placed sticker's sticker_id is also present in unlocked_stickers (FK integrity)
            let mut unlocked_set: HashSet<String> = profile
                .unlocked_stickers
                .iter()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
            for ps in &profile.placed_stickers {
                if !ps.id.trim().is_empty() {
                    unlocked_set.insert(ps.id.trim().to_string());
                }
            }

            // Upsert unlocked stickers first (parent of placed_stickers composite FK)
            let keep_unlocked: Vec<String> = unlocked_set.iter().cloned().collect();
            for sid in &keep_unlocked {
                sqlx::query(
                    r#"
                    INSERT INTO islandofword.unlocked_stickers (child_id, sticker_id, unlocked_at)
                    VALUES ($1, $2, NOW())
                    ON CONFLICT (child_id, sticker_id) DO NOTHING
                    "#,
                )
                .bind(child_id)
                .bind(sid)
                .execute(&mut *tx)
                .await
                .map_err(|e| format!("Failed to upsert unlocked_stickers {child_id}/{sid}: {e}"))?;
            }

            // Sync placed_stickers
            let keep_uids: Vec<String> = profile
                .placed_stickers
                .iter()
                .map(|ps| ps.uid.clone())
                .filter(|u| !u.is_empty())
                .collect();
            if keep_uids.is_empty() {
                sqlx::query("DELETE FROM islandofword.placed_stickers WHERE child_id = $1")
                    .bind(child_id)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| e.to_string())?;
            } else {
                sqlx::query(
                    "DELETE FROM islandofword.placed_stickers WHERE child_id = $1 AND NOT (uid = ANY($2))",
                )
                .bind(child_id)
                .bind(&keep_uids)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;

                for ps in &profile.placed_stickers {
                    if ps.uid.trim().is_empty() || ps.id.trim().is_empty() {
                        continue;
                    }
                    sqlx::query(
                        r#"
                        INSERT INTO islandofword.placed_stickers (child_id, uid, sticker_id, pos_x, pos_y, updated_at)
                        VALUES ($1, $2, $3, $4, $5, NOW())
                        ON CONFLICT (child_id, uid) DO UPDATE SET
                            sticker_id = EXCLUDED.sticker_id,
                            pos_x      = EXCLUDED.pos_x,
                            pos_y      = EXCLUDED.pos_y,
                            updated_at = NOW()
                        "#,
                    )
                    .bind(child_id)
                    .bind(&ps.uid)
                    .bind(ps.id.trim())
                    .bind(ps.x.min(100) as i16)
                    .bind(ps.y.min(100) as i16)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| format!("Failed to upsert placed_stickers {child_id}/{}: {e}", ps.uid))?;
                }
            }

            // Remove unlocked stickers no longer owned (after placed_stickers sync)
            if keep_unlocked.is_empty() {
                sqlx::query("DELETE FROM islandofword.unlocked_stickers WHERE child_id = $1")
                    .bind(child_id)
                    .execute(&mut *tx)
                    .await
                    .map_err(|e| e.to_string())?;
            } else {
                sqlx::query(
                    "DELETE FROM islandofword.unlocked_stickers WHERE child_id = $1 AND NOT (sticker_id = ANY($2))",
                )
                .bind(child_id)
                .bind(&keep_unlocked)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
            }
        }

        tx.commit()
            .await
            .map_err(|e| format!("Failed to commit Postgres tx: {e}"))?;
        Ok(())
    }
}

impl StateRepository for PostgresStateRepository {
    fn backend_name(&self) -> &'static str {
        "postgres"
    }

    fn is_ephemeral(&self) -> bool {
        self.ephemeral
    }

    fn storage_location(&self) -> String {
        "postgres://islandofword".to_string()
    }

    fn load(&self) -> std::io::Result<StoreData> {
        Err(std::io::Error::other(
            "PostgresStateRepository requires async load_async()",
        ))
    }

    fn save(&self, _data: &StoreData) -> std::io::Result<()> {
        Err(std::io::Error::other(
            "PostgresStateRepository requires async save_async()",
        ))
    }

    fn load_async(&self) -> RepoFuture<'_, Result<StoreData, String>> {
        Box::pin(async move { self.load_internal().await })
    }

    fn save_async<'a>(&'a self, data: &'a StoreData) -> RepoFuture<'a, Result<(), String>> {
        Box::pin(async move { self.save_internal(data).await })
    }

    fn ping(&self) -> RepoFuture<'_, Result<(), String>> {
        Box::pin(async move {
            sqlx::query_scalar::<_, i32>("SELECT 1")
                .fetch_one(&self.pool)
                .await
                .map(|_| ())
                .map_err(|e| format!("PostgreSQL ping failed: {e}"))
        })
    }
}

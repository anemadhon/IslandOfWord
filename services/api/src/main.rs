mod domain;
mod store;

use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use domain::adaptive::{
    apply_attempts, compute_stars, summarize_mastery, MasterySummary, SymbolAttempt,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    collections::HashMap,
    net::SocketAddr,
    sync::{Arc, RwLock},
};
use store::{ChildProfile, JsonFileStore, PlacedSticker, StoreData};
use tower_http::cors::{Any, CorsLayer};
use uuid::Uuid;

const MANIFEST_JSON: &str = include_str!("../../../packages/curriculum/manifest.json");
const PULAU_1_JSON: &str = include_str!("../../../packages/curriculum/pulau-1.json");
const PULAU_2_JSON: &str = include_str!("../../../packages/curriculum/pulau-2.json");

#[derive(Debug, Deserialize)]
struct CreateProfileReq {
    name: String,
    #[serde(default = "default_avatar")]
    avatar_id: String,
    age_range: String,
}

fn default_avatar() -> String {
    "turtle".to_string()
}

#[derive(Debug, Deserialize)]
struct UpdateProfileReq {
    name: Option<String>,
    avatar_id: Option<String>,
    age_range: Option<String>,
    active_island: Option<String>,
    screen_time_limit_min: Option<u16>,
}

#[derive(Debug, Deserialize)]
struct SubmitSessionReq {
    lesson_id: String,
    reward_sticker: Option<String>,
    offline_tip: Option<String>,
    attempts: Vec<SymbolAttempt>,
}

#[derive(Debug, Deserialize)]
struct UnlockStickerReq {
    sticker_id: String,
}

#[derive(Debug, Deserialize)]
struct SavePulaukuReq {
    placed_stickers: Vec<PlacedSticker>,
}

#[derive(Debug, Serialize)]
struct ProfileWithMasteryRes {
    #[serde(flatten)]
    profile: ChildProfile,
    mastery: MasterySummary,
}

#[derive(Debug, Serialize)]
struct SubmitSessionRes {
    lesson_id: String,
    stars: u8,
    completed_lessons: HashMap<String, u8>,
    unlocked_stickers: Vec<String>,
    mastery: MasterySummary,
}

#[derive(Debug, Serialize)]
struct PulaukuRes {
    unlocked_stickers: Vec<String>,
    placed_stickers: Vec<PlacedSticker>,
}

#[derive(Debug, Serialize)]
struct ParentReportRes {
    child_id: String,
    name: String,
    age_range: String,
    completed_count: usize,
    total_stars: u32,
    unlocked_stickers_count: usize,
    screen_time_limit_min: u16,
    mastery: MasterySummary,
    offline_tip: String,
}

struct AppState {
    store: JsonFileStore,
    data: RwLock<StoreData>,
}

impl AppState {
    fn new(store_path: String) -> Self {
        let store = JsonFileStore::new(store_path);
        let loaded = store.load();
        Self {
            store,
            data: RwLock::new(loaded),
        }
    }

    fn persist_locked(&self, data: &StoreData) {
        if let Err(err) = self.store.save(data) {
            eprintln!("Warning: failed to persist JSON store: {err}");
        }
    }
}

#[tokio::main]
async fn main() {
    let store_path =
        std::env::var("DATA_FILE").unwrap_or_else(|_| "data/store.json".to_string());
    let state = Arc::new(AppState::new(store_path.clone()));

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/v1/health", get(health))
        .route("/api/v1/curriculum/manifest", get(curriculum_manifest))
        .route(
            "/api/v1/curriculum/islands/{island_id}",
            get(curriculum_island),
        )
        .route("/api/v1/profiles", get(list_profiles).post(create_profile))
        .route(
            "/api/v1/profiles/{child_id}",
            get(get_profile).put(update_profile).delete(delete_profile),
        )
        .route("/api/v1/profiles/{child_id}/sessions", post(submit_session))
        .route(
            "/api/v1/profiles/{child_id}/stickers/unlock",
            post(unlock_sticker),
        )
        .route(
            "/api/v1/profiles/{child_id}/pulauku",
            get(get_pulauku).put(save_pulauku),
        )
        .route(
            "/api/v1/profiles/{child_id}/parent-report",
            get(parent_report),
        )
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], 4000));
    println!(
        "IslandOfWord Rust API listening on http://{addr} (JSON store: {store_path})"
    );
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("bind port 4000");
    axum::serve(listener, app).await.expect("serve axum");
}

async fn health(State(state): State<Arc<AppState>>) -> Json<Value> {
    let profiles_count = state.data.read().unwrap().profiles.len();
    Json(serde_json::json!({
        "status": "ok",
        "service": "island-of-word-api",
        "mascot": "tutu",
        "storage": "json-file",
        "store_path": state.store.path().display().to_string(),
        "profiles_count": profiles_count
    }))
}

async fn curriculum_manifest() -> Json<Value> {
    let parsed: Value = serde_json::from_str(MANIFEST_JSON).expect("valid manifest json");
    Json(parsed)
}

async fn curriculum_island(Path(island_id): Path<String>) -> Result<Json<Value>, StatusCode> {
    let raw = match island_id.as_str() {
        "pulau-1" => PULAU_1_JSON,
        "pulau-2" => PULAU_2_JSON,
        _ => return Err(StatusCode::NOT_FOUND),
    };
    let parsed: Value =
        serde_json::from_str(raw).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(parsed))
}

async fn list_profiles(State(state): State<Arc<AppState>>) -> Json<Vec<ProfileWithMasteryRes>> {
    let data = state.data.read().unwrap();
    let list = data
        .profiles
        .values()
        .cloned()
        .map(|profile| {
            let mastery = summarize_mastery(&profile.symbol_stats);
            ProfileWithMasteryRes { profile, mastery }
        })
        .collect();
    Json(list)
}

async fn create_profile(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateProfileReq>,
) -> (StatusCode, Json<ProfileWithMasteryRes>) {
    let id = Uuid::new_v4().to_string();
    let profile = ChildProfile {
        id: id.clone(),
        name: if payload.name.trim().is_empty() {
            "Penjelajah".to_string()
        } else {
            payload.name.trim().to_string()
        },
        avatar_id: if payload.avatar_id.trim().is_empty() {
            "turtle".to_string()
        } else {
            payload.avatar_id.trim().to_string()
        },
        age_range: payload.age_range,
        // Enforce step-by-step progression starting at Pulau 1
        active_island: "pulau-1".to_string(),
        screen_time_limit_min: 15,
        completed_lessons: HashMap::new(),
        unlocked_stickers: vec!["apel".to_string()],
        placed_stickers: vec![PlacedSticker {
            uid: "init-apel".to_string(),
            id: "apel".to_string(),
            x: 24,
            y: 66,
        }],
        symbol_stats: HashMap::new(),
        last_offline_tip:
            "Ajak anak menunjuk benda di rumah yang diawali bunyi A, I, U, E, atau O (misalnya: apel, ibu, uang, ember, obat)."
                .to_string(),
    };

    let mastery = summarize_mastery(&profile.symbol_stats);
    {
        let mut data = state.data.write().unwrap();
        data.profiles.insert(id, profile.clone());
        state.persist_locked(&data);
    }

    (
        StatusCode::CREATED,
        Json(ProfileWithMasteryRes { profile, mastery }),
    )
}

async fn get_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ProfileWithMasteryRes>, StatusCode> {
    let data = state.data.read().unwrap();
    let profile = data
        .profiles
        .get(&child_id)
        .cloned()
        .ok_or(StatusCode::NOT_FOUND)?;
    let mastery = summarize_mastery(&profile.symbol_stats);
    Ok(Json(ProfileWithMasteryRes { profile, mastery }))
}

async fn update_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<UpdateProfileReq>,
) -> Result<Json<ProfileWithMasteryRes>, StatusCode> {
    let mut data = state.data.write().unwrap();
    let profile = data
        .profiles
        .get_mut(&child_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    if let Some(name) = payload.name {
        let trimmed = name.trim();
        if !trimmed.is_empty() {
            profile.name = trimmed.to_string();
        }
    }
    if let Some(avatar_id) = payload.avatar_id {
        if !avatar_id.trim().is_empty() {
            profile.avatar_id = avatar_id.trim().to_string();
        }
    }
    if let Some(age_range) = payload.age_range {
        profile.age_range = age_range;
    }
    if let Some(active_island) = payload.active_island {
        profile.active_island = active_island;
    }
    if let Some(limit) = payload.screen_time_limit_min {
        profile.screen_time_limit_min = limit;
    }

    let updated = profile.clone();
    let mastery = summarize_mastery(&updated.symbol_stats);
    state.persist_locked(&data);

    Ok(Json(ProfileWithMasteryRes {
        profile: updated,
        mastery,
    }))
}

async fn delete_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> StatusCode {
    let mut data = state.data.write().unwrap();
    if data.profiles.remove(&child_id).is_some() {
        state.persist_locked(&data);
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    }
}

async fn submit_session(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<SubmitSessionReq>,
) -> Result<Json<SubmitSessionRes>, StatusCode> {
    let mut data = state.data.write().unwrap();
    let profile = data
        .profiles
        .get_mut(&child_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    let wrong = payload.attempts.iter().filter(|a| !a.correct).count() as u32;
    let stars = compute_stars(wrong);
    let prev = *profile
        .completed_lessons
        .get(&payload.lesson_id)
        .unwrap_or(&0);
    profile
        .completed_lessons
        .insert(payload.lesson_id.clone(), prev.max(stars));

    apply_attempts(&mut profile.symbol_stats, &payload.attempts);

    if let Some(sticker) = payload.reward_sticker {
        if !sticker.is_empty() && !profile.unlocked_stickers.contains(&sticker) {
            profile.unlocked_stickers.push(sticker);
        }
    }
    if let Some(tip) = payload.offline_tip {
        if !tip.is_empty() {
            profile.last_offline_tip = tip;
        }
    }

    let mastery = summarize_mastery(&profile.symbol_stats);
    let completed_lessons = profile.completed_lessons.clone();
    let unlocked_stickers = profile.unlocked_stickers.clone();
    state.persist_locked(&data);

    Ok(Json(SubmitSessionRes {
        lesson_id: payload.lesson_id,
        stars,
        completed_lessons,
        unlocked_stickers,
        mastery,
    }))
}

async fn unlock_sticker(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<UnlockStickerReq>,
) -> Result<Json<PulaukuRes>, StatusCode> {
    let mut data = state.data.write().unwrap();
    let profile = data
        .profiles
        .get_mut(&child_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    if !payload.sticker_id.is_empty() && !profile.unlocked_stickers.contains(&payload.sticker_id) {
        profile.unlocked_stickers.push(payload.sticker_id);
    }

    let res = PulaukuRes {
        unlocked_stickers: profile.unlocked_stickers.clone(),
        placed_stickers: profile.placed_stickers.clone(),
    };
    state.persist_locked(&data);
    Ok(Json(res))
}

async fn get_pulauku(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<PulaukuRes>, StatusCode> {
    let data = state.data.read().unwrap();
    let profile = data.profiles.get(&child_id).ok_or(StatusCode::NOT_FOUND)?;
    Ok(Json(PulaukuRes {
        unlocked_stickers: profile.unlocked_stickers.clone(),
        placed_stickers: profile.placed_stickers.clone(),
    }))
}

async fn save_pulauku(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<SavePulaukuReq>,
) -> Result<Json<PulaukuRes>, StatusCode> {
    let mut data = state.data.write().unwrap();
    let profile = data
        .profiles
        .get_mut(&child_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    profile.placed_stickers = payload.placed_stickers;

    let res = PulaukuRes {
        unlocked_stickers: profile.unlocked_stickers.clone(),
        placed_stickers: profile.placed_stickers.clone(),
    };
    state.persist_locked(&data);
    Ok(Json(res))
}

async fn parent_report(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ParentReportRes>, StatusCode> {
    let data = state.data.read().unwrap();
    let profile = data.profiles.get(&child_id).ok_or(StatusCode::NOT_FOUND)?;
    let total_stars: u32 = profile.completed_lessons.values().map(|&s| s as u32).sum();

    Ok(Json(ParentReportRes {
        child_id: profile.id.clone(),
        name: profile.name.clone(),
        age_range: profile.age_range.clone(),
        completed_count: profile.completed_lessons.len(),
        total_stars,
        unlocked_stickers_count: profile.unlocked_stickers.len(),
        screen_time_limit_min: profile.screen_time_limit_min,
        mastery: summarize_mastery(&profile.symbol_stats),
        offline_tip: profile.last_offline_tip.clone(),
    }))
}

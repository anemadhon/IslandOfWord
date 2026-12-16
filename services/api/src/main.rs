mod domain;

use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use domain::adaptive::{
    apply_attempts, compute_stars, summarize_mastery, MasterySummary, SymbolAttempt, SymbolStats,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    collections::HashMap,
    net::SocketAddr,
    sync::{Arc, RwLock},
};
use tower_http::cors::{Any, CorsLayer};
use uuid::Uuid;

const MANIFEST_JSON: &str = include_str!("../../../packages/curriculum/manifest.json");
const PULAU_1_JSON: &str = include_str!("../../../packages/curriculum/pulau-1.json");
const PULAU_2_JSON: &str = include_str!("../../../packages/curriculum/pulau-2.json");

#[derive(Debug, Clone, Serialize, Deserialize)]
struct ChildProfile {
    id: String,
    name: String,
    age_range: String,
    active_island: String,
    screen_time_limit_min: u16,
    completed_lessons: HashMap<String, u8>,
    unlocked_stickers: Vec<String>,
    symbol_stats: HashMap<String, SymbolStats>,
    last_offline_tip: String,
}

#[derive(Debug, Deserialize)]
struct CreateProfileReq {
    name: String,
    age_range: String,
}

#[derive(Debug, Deserialize)]
struct SubmitSessionReq {
    lesson_id: String,
    reward_sticker: Option<String>,
    offline_tip: Option<String>,
    attempts: Vec<SymbolAttempt>,
}

#[derive(Debug, Serialize)]
struct SubmitSessionRes {
    lesson_id: String,
    stars: u8,
    mastery: MasterySummary,
}

#[derive(Debug, Serialize)]
struct ParentReportRes {
    child_id: String,
    name: String,
    completed_count: usize,
    unlocked_stickers_count: usize,
    screen_time_limit_min: u16,
    mastery: MasterySummary,
    offline_tip: String,
}

#[derive(Default)]
struct AppState {
    profiles: RwLock<HashMap<String, ChildProfile>>,
}

#[tokio::main]
async fn main() {
    let state = Arc::new(AppState::default());

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/v1/health", get(health))
        .route("/api/v1/curriculum/manifest", get(curriculum_manifest))
        .route("/api/v1/curriculum/islands/{island_id}", get(curriculum_island))
        .route("/api/v1/profiles", post(create_profile))
        .route("/api/v1/profiles/{child_id}", get(get_profile))
        .route("/api/v1/profiles/{child_id}/sessions", post(submit_session))
        .route("/api/v1/profiles/{child_id}/parent-report", get(parent_report))
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], 4000));
    println!("IslandOfWord Rust API listening on http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.expect("bind port 4000");
    axum::serve(listener, app).await.expect("serve axum");
}

async fn health() -> Json<Value> {
    Json(serde_json::json!({
        "status": "ok",
        "service": "island-of-word-api",
        "mascot": "tutu"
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
    let parsed: Value = serde_json::from_str(raw).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(parsed))
}

async fn create_profile(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateProfileReq>,
) -> (StatusCode, Json<ChildProfile>) {
    let id = Uuid::new_v4().to_string();
    let active_island = if payload.age_range == "3-4" {
        "pulau-1".to_string()
    } else {
        "pulau-2".to_string()
    };

    let profile = ChildProfile {
        id: id.clone(),
        name: if payload.name.trim().is_empty() {
            "Penjelajah".to_string()
        } else {
            payload.name.trim().to_string()
        },
        age_range: payload.age_range,
        active_island,
        screen_time_limit_min: 15,
        completed_lessons: HashMap::new(),
        unlocked_stickers: vec!["apel".to_string()],
        symbol_stats: HashMap::new(),
        last_offline_tip: "Ajak anak menunjuk 3 benda di rumah lalu sebutkan bunyi huruf awalnya bersama-sama!".to_string(),
    };

    state.profiles.write().unwrap().insert(id, profile.clone());
    (StatusCode::CREATED, Json(profile))
}

async fn get_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ChildProfile>, StatusCode> {
    let store = state.profiles.read().unwrap();
    store
        .get(&child_id)
        .cloned()
        .map(Json)
        .ok_or(StatusCode::NOT_FOUND)
}

async fn submit_session(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<SubmitSessionReq>,
) -> Result<Json<SubmitSessionRes>, StatusCode> {
    let mut store = state.profiles.write().unwrap();
    let profile = store.get_mut(&child_id).ok_or(StatusCode::NOT_FOUND)?;

    let wrong = payload.attempts.iter().filter(|a| !a.correct).count() as u32;
    let stars = compute_stars(wrong);
    let prev = *profile.completed_lessons.get(&payload.lesson_id).unwrap_or(&0);
    profile
        .completed_lessons
        .insert(payload.lesson_id.clone(), prev.max(stars));

    apply_attempts(&mut profile.symbol_stats, &payload.attempts);

    if let Some(sticker) = payload.reward_sticker {
        if !profile.unlocked_stickers.contains(&sticker) {
            profile.unlocked_stickers.push(sticker);
        }
    }
    if let Some(tip) = payload.offline_tip {
        profile.last_offline_tip = tip;
    }

    let mastery = summarize_mastery(&profile.symbol_stats);
    Ok(Json(SubmitSessionRes {
        lesson_id: payload.lesson_id,
        stars,
        mastery,
    }))
}

async fn parent_report(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ParentReportRes>, StatusCode> {
    let store = state.profiles.read().unwrap();
    let profile = store.get(&child_id).ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(ParentReportRes {
        child_id: profile.id.clone(),
        name: profile.name.clone(),
        completed_count: profile.completed_lessons.len(),
        unlocked_stickers_count: profile.unlocked_stickers.len(),
        screen_time_limit_min: profile.screen_time_limit_min,
        mastery: summarize_mastery(&profile.symbol_stats),
        offline_tip: profile.last_offline_tip.clone(),
    }))
}

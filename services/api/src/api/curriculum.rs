use crate::state::AppState;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde_json::Value;
use std::sync::Arc;

pub async fn curriculum_manifest(State(state): State<Arc<AppState>>) -> Json<Value> {
    Json(state.catalog_repo.manifest().clone())
}

pub async fn curriculum_island(
    State(state): State<Arc<AppState>>,
    Path(island_id): Path<String>,
) -> Result<Json<Value>, StatusCode> {
    state
        .catalog_repo
        .find_island(&island_id)
        .cloned()
        .map(Json)
        .ok_or(StatusCode::NOT_FOUND)
}

pub async fn curriculum_stories(State(state): State<Arc<AppState>>) -> Json<Value> {
    Json(state.catalog_repo.stories().clone())
}

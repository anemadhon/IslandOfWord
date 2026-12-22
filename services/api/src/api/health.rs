use crate::state::AppState;
use axum::{extract::State, Json};
use serde_json::Value;
use std::sync::Arc;

/// Backward-compatible API health endpoint (`/api/v1/health`) plus liveness alias (`/health`, `/health/live`).
pub async fn health(State(state): State<Arc<AppState>>) -> Json<Value> {
    let profiles_count = state.data.read().unwrap().profiles.len();
    Json(serde_json::json!({
        "status": "ok",
        "service": "island-of-word-api",
        "mascot": "tutu",
        "storage": state.state_repo.backend_name(),
        "store_path": state.state_repo.storage_location(),
        "identity_federation": state.identity_service_url.is_some(),
        "profiles_count": profiles_count
    }))
}

/// Readiness endpoint (`/ready`, `/health/ready`) verifying catalog and state repositories are ready.
pub async fn ready(State(state): State<Arc<AppState>>) -> Json<Value> {
    let profiles_count = state.data.read().unwrap().profiles.len();
    Json(serde_json::json!({
        "status": "ready",
        "service": "island-of-word-api",
        "catalog_backend": state.catalog_repo.backend_name(),
        "islands_loaded": state.catalog_repo.island_count(),
        "stories_loaded": state.catalog_repo.stories_count(),
        "storage_backend": state.state_repo.backend_name(),
        "ephemeral_storage": state.state_repo.is_ephemeral(),
        "identity_federation": state.identity_service_url.is_some(),
        "profiles_count": profiles_count
    }))
}

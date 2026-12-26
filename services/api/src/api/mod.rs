pub mod curriculum;
pub mod health;
pub mod identity_client;
pub mod profiles;

use crate::state::AppState;
use axum::{
    routing::{get, post},
    Router,
};
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};

pub fn build_router(state: Arc<AppState>) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/health", get(health::health))
        .route("/health/live", get(health::health))
        .route("/ready", get(health::ready))
        .route("/health/ready", get(health::ready))
        .route("/api/v1/health", get(health::health))
        .route(
            "/api/v1/curriculum/manifest",
            get(curriculum::curriculum_manifest),
        )
        .route(
            "/api/v1/curriculum/islands/{island_id}",
            get(curriculum::curriculum_island),
        )
        .route(
            "/api/v1/curriculum/stories",
            get(curriculum::curriculum_stories),
        )
        .route(
            "/api/v1/profiles",
            get(profiles::list_profiles).post(profiles::create_profile),
        )
        .route(
            "/api/v1/profiles/{child_id}",
            get(profiles::get_profile)
                .put(profiles::update_profile)
                .delete(profiles::delete_profile),
        )
        .route(
            "/api/v1/profiles/{child_id}/link-app",
            post(profiles::link_profile_app),
        )
        .route(
            "/api/v1/profiles/{child_id}/sessions",
            post(profiles::submit_session),
        )
        .route(
            "/api/v1/profiles/{child_id}/stickers/unlock",
            post(profiles::unlock_sticker),
        )
        .route(
            "/api/v1/profiles/{child_id}/pulauku",
            get(profiles::get_pulauku).put(profiles::save_pulauku),
        )
        .route(
            "/api/v1/profiles/{child_id}/parent-report",
            get(profiles::parent_report),
        )
        .layer(cors)
        .with_state(state)
}

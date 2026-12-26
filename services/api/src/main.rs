use island_of_word_api::{
    api::build_router,
    state::AppState,
    storage::{build_state_repository_from_env, EmbeddedCurriculumRepository},
};
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;

#[tokio::main]
async fn main() {
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(4000);

    let store_path = std::env::var("STATE_FILE_PATH")
        .or_else(|_| std::env::var("DATA_FILE"))
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("data/store.json"));

    let catalog_repo = Arc::new(EmbeddedCurriculumRepository::load_embedded());
    let state_repo = build_state_repository_from_env(store_path).await;
    let state = Arc::new(AppState::with_repositories_async(catalog_repo, state_repo).await);

    let app = build_router(state.clone());
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    println!(
        "IslandOfWord Rust API listening on http://{addr} (catalog={}, storage={}, identity={}, location={})",
        state.catalog_repo.backend_name(),
        state.state_repo.backend_name(),
        state
            .identity_service_url
            .as_deref()
            .unwrap_or("disabled"),
        state.state_repo.storage_location(),
    );

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind TCP listener");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server error");
}

async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c()
            .await
            .expect("failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("failed to install SIGTERM handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    println!("Received shutdown signal, shutting down IslandOfWord API cleanly...");
}

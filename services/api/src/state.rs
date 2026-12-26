use crate::api::identity_client::resolve_identity_service_url;
use crate::models::StoreData;
use crate::storage::{
    CatalogRepository, EmbeddedCurriculumRepository, JsonFileStateRepository, StateRepository,
};
use std::path::PathBuf;
use std::sync::{Arc, RwLock};

pub struct AppState {
    pub catalog_repo: Arc<dyn CatalogRepository>,
    pub state_repo: Arc<dyn StateRepository>,
    pub identity_service_url: Option<String>,
    pub data: RwLock<StoreData>,
}

impl AppState {
    pub async fn with_repositories_async(
        catalog_repo: Arc<dyn CatalogRepository>,
        state_repo: Arc<dyn StateRepository>,
    ) -> Self {
        let identity_service_url = resolve_identity_service_url(state_repo.backend_name());
        Self::with_identity_url_async(catalog_repo, state_repo, identity_service_url).await
    }

    pub async fn with_identity_url_async(
        catalog_repo: Arc<dyn CatalogRepository>,
        state_repo: Arc<dyn StateRepository>,
        identity_service_url: Option<String>,
    ) -> Self {
        let loaded = state_repo.load_async().await.unwrap_or_else(|err| {
            eprintln!("Warning: failed to load state repository, starting empty: {err}");
            StoreData::default()
        });
        Self {
            catalog_repo,
            state_repo,
            identity_service_url,
            data: RwLock::new(loaded),
        }
    }

    pub fn with_repositories(
        catalog_repo: Arc<dyn CatalogRepository>,
        state_repo: Arc<dyn StateRepository>,
    ) -> Self {
        let identity_service_url = resolve_identity_service_url(state_repo.backend_name());
        Self::with_identity_url(catalog_repo, state_repo, identity_service_url)
    }

    pub fn with_identity_url(
        catalog_repo: Arc<dyn CatalogRepository>,
        state_repo: Arc<dyn StateRepository>,
        identity_service_url: Option<String>,
    ) -> Self {
        let loaded = state_repo.load().unwrap_or_else(|err| {
            eprintln!("Warning: failed to load state repository, starting empty: {err}");
            StoreData::default()
        });
        Self {
            catalog_repo,
            state_repo,
            identity_service_url,
            data: RwLock::new(loaded),
        }
    }

    pub fn load_json(store_path: impl Into<PathBuf>) -> Self {
        let catalog_repo = Arc::new(EmbeddedCurriculumRepository::load_embedded());
        let state_repo = Arc::new(JsonFileStateRepository::new(store_path));
        Self::with_repositories(catalog_repo, state_repo)
    }

    pub fn persist_locked(&self, data: &StoreData) {
        if let Err(err) = self.state_repo.save(data) {
            eprintln!(
                "Warning: failed to persist state ({}): {err}",
                self.state_repo.backend_name()
            );
        }
    }

    pub async fn persist(&self) {
        let snapshot = self.data.read().unwrap().clone();
        if let Err(err) = self.state_repo.save_async(&snapshot).await {
            eprintln!(
                "Warning: failed to persist state ({}): {err}",
                self.state_repo.backend_name()
            );
        }
    }
}

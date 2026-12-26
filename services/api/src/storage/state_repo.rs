use crate::models::StoreData;
use std::future::Future;
use std::pin::Pin;

pub type RepoFuture<'a, T> = Pin<Box<dyn Future<Output = T> + Send + 'a>>;

/// Persistence contract for child progress, stickers, and adaptive mastery state.
/// Implementations can be swapped via `STORAGE_BACKEND` (`json`, `memory`, `postgres`)
/// without modifying HTTP handlers or adaptive mastery domain logic.
pub trait StateRepository: Send + Sync {
    fn backend_name(&self) -> &'static str;
    fn is_ephemeral(&self) -> bool;
    fn storage_location(&self) -> String;
    fn load(&self) -> std::io::Result<StoreData>;
    fn save(&self, data: &StoreData) -> std::io::Result<()>;

    fn load_async(&self) -> RepoFuture<'_, Result<StoreData, String>> {
        let res = self.load().map_err(|e| e.to_string());
        Box::pin(async move { res })
    }

    fn save_async<'a>(&'a self, data: &'a StoreData) -> RepoFuture<'a, Result<(), String>> {
        let res = self.save(data).map_err(|e| e.to_string());
        Box::pin(async move { res })
    }

    fn ping(&self) -> RepoFuture<'_, Result<(), String>> {
        Box::pin(async { Ok(()) })
    }
}

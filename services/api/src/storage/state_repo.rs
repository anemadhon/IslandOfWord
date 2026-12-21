use crate::models::StoreData;

/// Persistence contract for child progress, stickers, and adaptive mastery state.
/// Implementations can be swapped via `STORAGE_BACKEND` (`json`, `memory`, future `postgres`)
/// without modifying HTTP handlers or adaptive mastery domain logic.
pub trait StateRepository: Send + Sync {
    fn backend_name(&self) -> &'static str;
    fn is_ephemeral(&self) -> bool;
    fn storage_location(&self) -> String;
    fn load(&self) -> std::io::Result<StoreData>;
    fn save(&self, data: &StoreData) -> std::io::Result<()>;
}

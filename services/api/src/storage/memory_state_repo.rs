use crate::models::StoreData;
use crate::storage::state_repo::StateRepository;
use std::sync::RwLock;

/// In-memory `StateRepository` implementation for isolated tests and ephemeral runs.
pub struct InMemoryStateRepository {
    snapshot: RwLock<StoreData>,
}

impl InMemoryStateRepository {
    pub fn new() -> Self {
        Self {
            snapshot: RwLock::new(StoreData::default()),
        }
    }
}

impl Default for InMemoryStateRepository {
    fn default() -> Self {
        Self::new()
    }
}

impl StateRepository for InMemoryStateRepository {
    fn backend_name(&self) -> &'static str {
        "memory"
    }

    fn is_ephemeral(&self) -> bool {
        true
    }

    fn storage_location(&self) -> String {
        "memory://ephemeral".to_string()
    }

    fn load(&self) -> std::io::Result<StoreData> {
        let guard = self.snapshot.read().unwrap();
        Ok(guard.clone())
    }

    fn save(&self, data: &StoreData) -> std::io::Result<()> {
        let mut guard = self.snapshot.write().unwrap();
        *guard = data.clone();
        Ok(())
    }
}

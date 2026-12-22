use serde_json::Value;
use std::collections::HashMap;

const MANIFEST_JSON: &str = include_str!("../../../../packages/curriculum/manifest.json");
const PULAU_1_JSON: &str = include_str!("../../../../packages/curriculum/pulau-1.json");
const PULAU_2_JSON: &str = include_str!("../../../../packages/curriculum/pulau-2.json");

/// Read-only curriculum catalog abstraction decoupled from JSON files / SQL storage.
pub trait CatalogRepository: Send + Sync {
    fn backend_name(&self) -> &'static str;
    fn manifest(&self) -> &Value;
    fn find_island(&self, island_id: &str) -> Option<&Value>;
    fn island_count(&self) -> usize;
}

pub struct EmbeddedCurriculumRepository {
    manifest: Value,
    islands: HashMap<String, Value>,
}

impl EmbeddedCurriculumRepository {
    pub fn load_embedded() -> Self {
        let manifest: Value =
            serde_json::from_str(MANIFEST_JSON).expect("valid embedded curriculum manifest.json");
        let pulau_1: Value =
            serde_json::from_str(PULAU_1_JSON).expect("valid embedded pulau-1.json");
        let pulau_2: Value =
            serde_json::from_str(PULAU_2_JSON).expect("valid embedded pulau-2.json");

        let mut islands = HashMap::new();
        islands.insert("pulau-1".to_string(), pulau_1);
        islands.insert("pulau-2".to_string(), pulau_2);

        Self { manifest, islands }
    }
}

impl CatalogRepository for EmbeddedCurriculumRepository {
    fn backend_name(&self) -> &'static str {
        "embedded-curriculum"
    }

    fn manifest(&self) -> &Value {
        &self.manifest
    }

    fn find_island(&self, island_id: &str) -> Option<&Value> {
        self.islands.get(island_id)
    }

    fn island_count(&self) -> usize {
        self.islands.len()
    }
}

pub mod catalog;
pub mod json_state_repo;
pub mod memory_state_repo;
pub mod state_repo;

use std::path::PathBuf;
use std::sync::Arc;

pub use catalog::{CatalogRepository, EmbeddedCurriculumRepository};
pub use json_state_repo::JsonFileStateRepository;
pub use memory_state_repo::InMemoryStateRepository;
pub use state_repo::StateRepository;

/// Builds the configured `StateRepository` implementation from `STORAGE_BACKEND`.
/// Defaults to `"json"` (`JsonFileStateRepository`), supports `"memory"`, and reserves
/// `"postgres"` for the upcoming PostgreSQL adapter.
pub fn build_state_repository_from_env(default_json_path: PathBuf) -> Arc<dyn StateRepository> {
    let backend = std::env::var("STORAGE_BACKEND")
        .unwrap_or_else(|_| "json".to_string())
        .trim()
        .to_lowercase();

    match backend.as_str() {
        "" | "json" | "json-file" => Arc::new(JsonFileStateRepository::new(default_json_path)),
        "memory" | "in-memory" => Arc::new(InMemoryStateRepository::new()),
        "postgres" | "postgresql" => {
            panic!(
                "STORAGE_BACKEND=postgres is reserved for the upcoming PostgreSQL repository adapter; use STORAGE_BACKEND=json or memory for now"
            );
        }
        other => {
            panic!(
                "Unsupported STORAGE_BACKEND '{other}'. Supported values: json, memory (postgres coming next)"
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{ChildProfile, PlacedSticker, StoreData};
    use std::collections::HashMap;

    #[test]
    fn embedded_curriculum_repository_loads_manifest_and_islands() {
        let repo = EmbeddedCurriculumRepository::load_embedded();
        assert_eq!(repo.backend_name(), "embedded-curriculum");
        assert_eq!(repo.island_count(), 2);
        assert_eq!(repo.manifest()["mascot"], "tutu");
        assert!(repo.find_island("pulau-1").is_some());
        assert!(repo.find_island("pulau-2").is_some());
        assert!(repo.find_island("pulau-99").is_none());
    }

    #[test]
    fn json_file_state_repository_saves_atomically_and_reloads() {
        let tmp_file = std::env::temp_dir().join(format!(
            "island_of_word_repo_test_{}.json",
            uuid::Uuid::new_v4()
        ));
        let repo = JsonFileStateRepository::new(&tmp_file);
        assert_eq!(repo.backend_name(), "json-file");
        assert!(repo.is_ephemeral());
        assert!(repo.load().expect("default load").profiles.is_empty());

        let mut data = StoreData::default();
        data.profiles.insert(
            "child-1".into(),
            ChildProfile {
                id: "child-1".into(),
                name: "Rara".into(),
                avatar_id: "turtle".into(),
                age_range: "4-5".into(),
                active_island: "pulau-1".into(),
                screen_time_limit_min: 15,
                completed_lessons: HashMap::from([("1.1".into(), 3)]),
                unlocked_stickers: vec!["apel".into()],
                placed_stickers: vec![PlacedSticker {
                    uid: "s1".into(),
                    id: "apel".into(),
                    x: 24,
                    y: 66,
                }],
                symbol_stats: HashMap::new(),
                last_offline_tip: "Tips offline".into(),
            },
        );

        repo.save(&data).expect("atomic save ok");
        let reloaded = repo.load().expect("reload ok");
        assert_eq!(reloaded.profiles.len(), 1);
        let p = reloaded.profiles.get("child-1").expect("child exists");
        assert_eq!(p.name, "Rara");
        assert_eq!(p.completed_lessons.get("1.1"), Some(&3));
        assert_eq!(p.placed_stickers.len(), 1);

        let _ = std::fs::remove_file(&tmp_file);
    }

    #[test]
    fn in_memory_state_repository_roundtrips_state() {
        let repo = InMemoryStateRepository::new();
        assert_eq!(repo.backend_name(), "memory");
        assert!(repo.is_ephemeral());

        let mut data = StoreData::default();
        data.profiles.insert(
            "child-mem".into(),
            ChildProfile {
                id: "child-mem".into(),
                name: "Bima".into(),
                avatar_id: "dolphin".into(),
                age_range: "5-6".into(),
                active_island: "pulau-2".into(),
                screen_time_limit_min: 20,
                completed_lessons: HashMap::from([("1.1".into(), 3), ("1.2".into(), 2)]),
                unlocked_stickers: vec!["apel".into(), "ikan".into()],
                placed_stickers: vec![],
                symbol_stats: HashMap::new(),
                last_offline_tip: "Tip".into(),
            },
        );

        repo.save(&data).expect("save ok");
        let reloaded = repo.load().expect("load ok");
        let p = reloaded.profiles.get("child-mem").expect("child exists");
        assert_eq!(p.name, "Bima");
        assert_eq!(p.completed_lessons.len(), 2);
    }
}

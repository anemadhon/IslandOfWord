pub mod catalog;
pub mod json_state_repo;
pub mod memory_state_repo;
pub mod postgres_state_repo;
pub mod state_repo;

use std::path::PathBuf;
use std::sync::Arc;

pub use catalog::{CatalogRepository, EmbeddedCurriculumRepository};
pub use json_state_repo::JsonFileStateRepository;
pub use memory_state_repo::InMemoryStateRepository;
pub use postgres_state_repo::PostgresStateRepository;
pub use state_repo::StateRepository;

/// Builds the configured `StateRepository` implementation from `STORAGE_BACKEND`.
/// Defaults to `"json"` (`JsonFileStateRepository`), supports `"memory"` and `"postgres"`.
pub async fn build_state_repository_from_env(default_json_path: PathBuf) -> Arc<dyn StateRepository> {
    let backend = std::env::var("STORAGE_BACKEND")
        .unwrap_or_else(|_| "json".to_string())
        .trim()
        .to_lowercase();

    match backend.as_str() {
        "" | "json" | "json-file" => Arc::new(JsonFileStateRepository::new(default_json_path)),
        "memory" | "in-memory" => Arc::new(InMemoryStateRepository::new()),
        "postgres" | "postgresql" => {
            let db_url = std::env::var("ISLANDOFWORD_DATABASE_URL")
                .or_else(|_| std::env::var("DATABASE_URL"))
                .expect("DATABASE_URL (or ISLANDOFWORD_DATABASE_URL) is required when STORAGE_BACKEND=postgres");
            let repo = PostgresStateRepository::connect(
                &db_url,
                Some(default_json_path.as_path()),
                false,
            )
            .await
            .expect("failed to initialize IslandOfWord PostgresStateRepository");
            Arc::new(repo)
        }
        other => {
            panic!(
                "Unsupported STORAGE_BACKEND '{other}'. Supported values: json, memory, postgres"
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::StoreData;
    use std::collections::HashMap;

    #[test]
    fn embedded_curriculum_repository_loads_manifest_and_islands() {
        let repo = EmbeddedCurriculumRepository::load_embedded();
        assert_eq!(repo.backend_name(), "embedded-curriculum");
        assert_eq!(repo.island_count(), 4);
        assert_eq!(repo.stories_count(), 4);
        assert_eq!(repo.manifest()["mascot"], "tutu");
        assert_eq!(repo.manifest()["totalLessons"], 20);
        assert!(repo.find_island("pulau-1").is_some());
        assert!(repo.find_island("pulau-2").is_some());
        assert!(repo.find_island("pulau-3").is_some());
        assert!(repo.find_island("pulau-4").is_some());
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
        let mut p1 = crate::models::new_default_profile(
            "child-1".into(),
            "Rara".into(),
            "turtle".into(),
            "4-5".into(),
            5,
            "girl".into(),
            "id".into(),
            "id".into(),
            15,
        );
        p1.completed_lessons = HashMap::from([("1.1".into(), 3)]);
        p1.last_offline_tip = "Tips offline".into();
        data.profiles.insert("child-1".into(), p1);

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
        let mut p_mem = crate::models::new_default_profile(
            "child-mem".into(),
            "Bima".into(),
            "dolphin".into(),
            "5-6".into(),
            6,
            "boy".into(),
            "id".into(),
            "bilingual".into(),
            20,
        );
        p_mem.active_island = "pulau-2".into();
        p_mem.completed_lessons = HashMap::from([("1.1".into(), 3), ("1.2".into(), 2)]);
        p_mem.unlocked_stickers = vec!["apel".into(), "ikan".into()];
        p_mem.placed_stickers = vec![];
        p_mem.last_offline_tip = "Tip".into();
        data.profiles.insert("child-mem".into(), p_mem);

        repo.save(&data).expect("save ok");
        let reloaded = repo.load().expect("load ok");
        let p = reloaded.profiles.get("child-mem").expect("child exists");
        assert_eq!(p.name, "Bima");
        assert_eq!(p.completed_lessons.len(), 2);
    }
}

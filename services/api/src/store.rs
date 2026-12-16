use crate::domain::adaptive::SymbolStats;
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    fs,
    path::{Path, PathBuf},
};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlacedSticker {
    pub uid: String,
    pub id: String,
    pub x: u16,
    pub y: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChildProfile {
    pub id: String,
    pub name: String,
    #[serde(default = "default_avatar")]
    pub avatar_id: String,
    pub age_range: String,
    pub active_island: String,
    pub screen_time_limit_min: u16,
    pub completed_lessons: HashMap<String, u8>,
    pub unlocked_stickers: Vec<String>,
    #[serde(default)]
    pub placed_stickers: Vec<PlacedSticker>,
    pub symbol_stats: HashMap<String, SymbolStats>,
    pub last_offline_tip: String,
}

fn default_avatar() -> String {
    "turtle".to_string()
}

#[derive(Debug, Default, Serialize, Deserialize)]
pub struct StoreData {
    pub profiles: HashMap<String, ChildProfile>,
}

pub struct JsonFileStore {
    path: PathBuf,
}

impl JsonFileStore {
    pub fn new(path: impl Into<PathBuf>) -> Self {
        Self { path: path.into() }
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    pub fn load(&self) -> StoreData {
        if !self.path.exists() {
            return StoreData::default();
        }
        match fs::read_to_string(&self.path) {
            Ok(raw) => serde_json::from_str::<StoreData>(&raw).unwrap_or_default(),
            Err(_) => StoreData::default(),
        }
    }

    pub fn save(&self, data: &StoreData) -> std::io::Result<()> {
        if let Some(parent) = self.path.parent() {
            if !parent.as_os_str().is_empty() {
                fs::create_dir_all(parent)?;
            }
        }
        let pretty = serde_json::to_string_pretty(data)
            .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))?;

        let tmp_path = self.path.with_extension("json.tmp");
        fs::write(&tmp_path, pretty)?;
        fs::rename(&tmp_path, &self.path)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saves_and_reloads_profiles_json() {
        let tmp_file = std::env::temp_dir().join(format!(
            "island_of_word_store_test_{}.json",
            uuid::Uuid::new_v4()
        ));
        let store = JsonFileStore::new(&tmp_file);
        assert!(store.load().profiles.is_empty());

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

        store.save(&data).expect("save store json");
        let reloaded = store.load();
        assert_eq!(reloaded.profiles.len(), 1);
        let p = reloaded.profiles.get("child-1").expect("child exists");
        assert_eq!(p.name, "Rara");
        assert_eq!(p.completed_lessons.get("1.1"), Some(&3));
        assert_eq!(p.placed_stickers.len(), 1);

        let _ = fs::remove_file(&tmp_file);
    }
}

use crate::models::StoreData;
use crate::storage::state_repo::StateRepository;
use std::fs;
use std::path::{Path, PathBuf};

/// Atomic JSON file implementation of `StateRepository` for zero-setup local dev and beta.
pub struct JsonFileStateRepository {
    path: PathBuf,
}

impl JsonFileStateRepository {
    pub fn new(path: impl Into<PathBuf>) -> Self {
        Self { path: path.into() }
    }

    pub fn path(&self) -> &Path {
        &self.path
    }
}

impl StateRepository for JsonFileStateRepository {
    fn backend_name(&self) -> &'static str {
        "json-file"
    }

    fn is_ephemeral(&self) -> bool {
        true
    }

    fn storage_location(&self) -> String {
        self.path.display().to_string()
    }

    fn load(&self) -> std::io::Result<StoreData> {
        if !self.path.exists() {
            return Ok(StoreData::default());
        }
        let raw = fs::read_to_string(&self.path)?;
        match serde_json::from_str::<StoreData>(&raw) {
            Ok(parsed) => Ok(parsed),
            Err(err) => {
                eprintln!(
                    "Warning: failed to parse JSON store at {}, starting empty: {err}",
                    self.path.display()
                );
                Ok(StoreData::default())
            }
        }
    }

    fn save(&self, data: &StoreData) -> std::io::Result<()> {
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

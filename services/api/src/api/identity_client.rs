use serde::Deserialize;
use serde_json::Value;
use std::sync::OnceLock;
use std::time::Duration;

#[derive(Debug, Clone, Deserialize)]
pub struct SharedChildProfile {
    pub id: String,
    pub nickname: String,
    #[serde(default)]
    pub avatar_id: String,
    #[serde(default = "default_age")]
    pub age_years: u8,
    #[serde(default)]
    pub age_group: String,
    #[serde(default)]
    pub gender: String,
    #[serde(default)]
    pub profile_completed: bool,
    #[serde(default = "default_locale")]
    pub ui_locale: String,
    #[serde(default = "default_audio_mode")]
    pub audio_mode: String,
    #[serde(default = "default_daily_limit")]
    pub daily_limit_minutes: u16,
}

fn default_age() -> u8 {
    4
}
fn default_locale() -> String {
    "id".to_string()
}
fn default_audio_mode() -> String {
    "bilingual".to_string()
}
fn default_daily_limit() -> u16 {
    15
}

#[derive(Debug, Deserialize)]
struct Envelope<T> {
    data: T,
}

fn http_client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .timeout(Duration::from_secs(3))
            .build()
            .expect("failed to build identity reqwest client")
    })
}

/// Resolves `IDENTITY_SERVICE_URL` for non-memory storage backends.
/// Memory backend (used in isolated unit/integration tests) disables remote calls by default
/// unless explicitly configured via `AppState::with_identity_url`.
pub fn resolve_identity_service_url(storage_backend: &str) -> Option<String> {
    if storage_backend == "memory" {
        return None;
    }
    let raw = std::env::var("IDENTITY_SERVICE_URL")
        .unwrap_or_else(|_| "http://127.0.0.1:8786".to_string());
    let trimmed = raw.trim().trim_end_matches('/');
    if trimmed.is_empty()
        || trimmed.eq_ignore_ascii_case("disabled")
        || trimmed.eq_ignore_ascii_case("off")
        || trimmed.eq_ignore_ascii_case("none")
    {
        return None;
    }
    Some(trimmed.to_string())
}

pub async fn list_children(base_url: &str) -> Result<Vec<SharedChildProfile>, String> {
    let url = format!("{base_url}/api/v1/children");
    let res = http_client()
        .get(&url)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("identity list_children HTTP {}", res.status()));
    }
    let env: Envelope<Vec<SharedChildProfile>> = res.json().await.map_err(|e| e.to_string())?;
    Ok(env.data)
}

pub async fn get_child(
    base_url: &str,
    child_id: &str,
) -> Result<Option<SharedChildProfile>, String> {
    let url = format!("{base_url}/api/v1/children/{child_id}");
    let res = http_client()
        .get(&url)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if res.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    if !res.status().is_success() {
        return Err(format!("identity get_child HTTP {}", res.status()));
    }
    let env: Envelope<SharedChildProfile> = res.json().await.map_err(|e| e.to_string())?;
    Ok(Some(env.data))
}

pub async fn create_child(
    base_url: &str,
    payload: &Value,
) -> Result<SharedChildProfile, String> {
    let url = format!("{base_url}/api/v1/children");
    let res = http_client()
        .post(&url)
        .json(payload)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("identity create_child HTTP {}", res.status()));
    }
    let env: Envelope<SharedChildProfile> = res.json().await.map_err(|e| e.to_string())?;
    Ok(env.data)
}

pub async fn update_child(
    base_url: &str,
    child_id: &str,
    payload: &Value,
) -> Result<Option<SharedChildProfile>, String> {
    let url = format!("{base_url}/api/v1/children/{child_id}");
    let res = http_client()
        .patch(&url)
        .json(payload)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if res.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    if !res.status().is_success() {
        return Err(format!("identity update_child HTTP {}", res.status()));
    }
    let env: Envelope<SharedChildProfile> = res.json().await.map_err(|e| e.to_string())?;
    Ok(Some(env.data))
}

pub async fn delete_child(base_url: &str, child_id: &str) -> Result<bool, String> {
    let url = format!("{base_url}/api/v1/children/{child_id}");
    let res = http_client()
        .delete(&url)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if res.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(false);
    }
    if !res.status().is_success() {
        return Err(format!("identity delete_child HTTP {}", res.status()));
    }
    Ok(true)
}

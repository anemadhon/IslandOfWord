use crate::domain::adaptive::{MasterySummary, SymbolAttempt, SymbolStats};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlacedSticker {
    pub uid: String,
    pub id: String,
    pub x: u16,
    pub y: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChildAppLink {
    pub app_id: String,
    pub app_display_name: String,
    pub linked_at: String,
    pub last_active_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChildProfile {
    pub id: String,
    pub name: String,
    #[serde(default = "default_avatar")]
    pub avatar_id: String,
    pub age_range: String,
    #[serde(default = "default_age_years")]
    pub age_years: u8,
    #[serde(default = "default_gender")]
    pub gender: String,
    #[serde(default = "default_ui_locale")]
    pub ui_locale: String,
    #[serde(default = "default_audio_mode")]
    pub audio_mode: String,
    #[serde(default = "default_profile_completed")]
    pub profile_completed: bool,
    pub active_island: String,
    pub screen_time_limit_min: u16,
    pub completed_lessons: HashMap<String, u8>,
    pub unlocked_stickers: Vec<String>,
    #[serde(default)]
    pub placed_stickers: Vec<PlacedSticker>,
    pub symbol_stats: HashMap<String, SymbolStats>,
    pub last_offline_tip: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub created_by_app: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub linked_apps: Option<Vec<ChildAppLink>>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub linked_to_current_app: Option<bool>,
}

pub fn default_avatar() -> String {
    "turtle".to_string()
}

pub fn default_age_years() -> u8 {
    4
}

pub fn default_gender() -> String {
    "girl".to_string()
}

pub fn default_ui_locale() -> String {
    "id".to_string()
}

pub fn default_audio_mode() -> String {
    "id".to_string()
}

pub fn default_profile_completed() -> bool {
    true
}

pub fn normalize_gender(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "boy" => "boy".to_string(),
        "girl" => "girl".to_string(),
        _ => "girl".to_string(),
    }
}

pub fn age_range_to_years(age_range: &str) -> u8 {
    match age_range.trim() {
        "3-4" => 4,
        "4-5" => 5,
        "5-6" => 6,
        "6-7" => 7,
        _ => 4,
    }
}

pub fn age_years_to_range(age_years: u8) -> String {
    match age_years {
        0..=4 => "3-4".to_string(),
        5 => "4-5".to_string(),
        6 => "5-6".to_string(),
        _ => "6-7".to_string(),
    }
}

pub fn default_offline_tip() -> String {
    "Ajak anak menunjuk benda di rumah yang diawali bunyi A, I, U, E, atau O (misalnya: apel, ibu, uang, ember, obat)."
        .to_string()
}

pub fn new_default_profile(
    id: String,
    name: String,
    avatar_id: String,
    age_range: String,
    age_years: u8,
    gender: String,
    ui_locale: String,
    audio_mode: String,
    screen_time_limit_min: u16,
) -> ChildProfile {
    ChildProfile {
        id,
        name,
        avatar_id,
        age_range,
        age_years,
        gender,
        ui_locale,
        audio_mode,
        profile_completed: true,
        active_island: "pulau-1".to_string(),
        screen_time_limit_min,
        completed_lessons: HashMap::new(),
        unlocked_stickers: vec!["apel".to_string()],
        placed_stickers: vec![PlacedSticker {
            uid: "init-apel".to_string(),
            id: "apel".to_string(),
            x: 24,
            y: 66,
        }],
        symbol_stats: HashMap::new(),
        last_offline_tip: default_offline_tip(),
        created_by_app: None,
        linked_apps: None,
        linked_to_current_app: None,
    }
}

#[derive(Debug, Default, Clone, Serialize, Deserialize)]
pub struct StoreData {
    pub profiles: HashMap<String, ChildProfile>,
}

#[derive(Debug, Deserialize)]
pub struct CreateProfileReq {
    pub name: String,
    #[serde(default = "default_avatar")]
    pub avatar_id: String,
    pub age_range: String,
    #[serde(default = "default_gender")]
    pub gender: String,
    pub ui_locale: Option<String>,
    pub audio_mode: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateProfileReq {
    pub name: Option<String>,
    pub avatar_id: Option<String>,
    pub age_range: Option<String>,
    pub gender: Option<String>,
    pub ui_locale: Option<String>,
    pub audio_mode: Option<String>,
    pub active_island: Option<String>,
    pub screen_time_limit_min: Option<u16>,
}

#[derive(Debug, Deserialize)]
pub struct SubmitSessionReq {
    pub lesson_id: String,
    pub reward_sticker: Option<String>,
    pub offline_tip: Option<String>,
    pub attempts: Vec<SymbolAttempt>,
}

#[derive(Debug, Deserialize)]
pub struct UnlockStickerReq {
    pub sticker_id: String,
}

#[derive(Debug, Deserialize)]
pub struct SavePulaukuReq {
    pub placed_stickers: Vec<PlacedSticker>,
}

#[derive(Debug, Serialize)]
pub struct ProfileWithMasteryRes {
    #[serde(flatten)]
    pub profile: ChildProfile,
    pub mastery: MasterySummary,
}

#[derive(Debug, Serialize)]
pub struct SubmitSessionRes {
    pub lesson_id: String,
    pub stars: u8,
    pub completed_lessons: HashMap<String, u8>,
    pub unlocked_stickers: Vec<String>,
    pub mastery: MasterySummary,
}

#[derive(Debug, Serialize)]
pub struct PulaukuRes {
    pub unlocked_stickers: Vec<String>,
    pub placed_stickers: Vec<PlacedSticker>,
}

#[derive(Debug, Serialize)]
pub struct ParentReportRes {
    pub child_id: String,
    pub name: String,
    pub age_range: String,
    pub gender: String,
    pub completed_count: usize,
    pub total_stars: u32,
    pub unlocked_stickers_count: usize,
    pub screen_time_limit_min: u16,
    pub mastery: MasterySummary,
    pub offline_tip: String,
}

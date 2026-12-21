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

pub fn default_avatar() -> String {
    "turtle".to_string()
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
}

#[derive(Debug, Deserialize)]
pub struct UpdateProfileReq {
    pub name: Option<String>,
    pub avatar_id: Option<String>,
    pub age_range: Option<String>,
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
    pub completed_count: usize,
    pub total_stars: u32,
    pub unlocked_stickers_count: usize,
    pub screen_time_limit_min: u16,
    pub mastery: MasterySummary,
    pub offline_tip: String,
}

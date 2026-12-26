use crate::api::identity_client::{self, SharedChildProfile};
use crate::domain::adaptive::{apply_attempts, compute_stars, summarize_mastery};
use crate::models::{
    age_range_to_years, age_years_to_range, default_avatar, new_default_profile, normalize_gender,
    ChildProfile, CreateProfileReq, ParentReportRes, ProfileWithMasteryRes, PulaukuRes,
    SavePulaukuReq, SubmitSessionReq, SubmitSessionRes, UnlockStickerReq, UpdateProfileReq,
};
use crate::state::AppState;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde_json::{json, Map, Value};
use std::sync::Arc;
use uuid::Uuid;

fn island_avatar_or_default(existing_local: Option<&str>, shared_avatar: &str) -> String {
    const VALID_ISLAND_AVATARS: [&str; 4] = ["turtle", "dolphin", "bird", "crab"];
    if let Some(av) = existing_local {
        if VALID_ISLAND_AVATARS.contains(&av) {
            return av.to_string();
        }
    }
    if VALID_ISLAND_AVATARS.contains(&shared_avatar) {
        shared_avatar.to_string()
    } else {
        default_avatar()
    }
}

/// Merge shared identity profile from `edtech-identity-service` (`:8786`) with
/// IslandOfWord's local progress state (completed lessons, stickers, Pulauku, adaptive mastery).
fn merge_shared_with_local(
    shared: &SharedChildProfile,
    local: Option<&ChildProfile>,
) -> ChildProfile {
    let gender = normalize_gender(&shared.gender);
    let age_years = if shared.age_years > 0 {
        shared.age_years
    } else {
        4
    };
    let derived_range = age_years_to_range(age_years);
    let name = if shared.nickname.trim().is_empty() {
        local
            .map(|p| p.name.clone())
            .filter(|n| !n.trim().is_empty())
            .unwrap_or_else(|| "Penjelajah".to_string())
    } else {
        shared.nickname.trim().to_string()
    };

    if let Some(existing) = local {
        let mut merged = existing.clone();
        merged.id = shared.id.clone();
        merged.name = name;
        merged.avatar_id = island_avatar_or_default(Some(&existing.avatar_id), &shared.avatar_id);
        merged.age_years = age_years;
        merged.age_range = derived_range;
        merged.gender = gender;
        merged.ui_locale = shared.ui_locale.clone();
        merged.audio_mode = shared.audio_mode.clone();
        merged.profile_completed = shared.profile_completed;
        if shared.daily_limit_minutes > 0 {
            merged.screen_time_limit_min = shared.daily_limit_minutes;
        }
        merged.created_by_app = shared.created_by_app.clone();
        merged.linked_apps = shared.linked_apps.clone();
        merged.linked_to_current_app = shared.linked_to_current_app;
        merged
    } else {
        let mut profile = new_default_profile(
            shared.id.clone(),
            name,
            island_avatar_or_default(None, &shared.avatar_id),
            derived_range,
            age_years,
            gender,
            shared.ui_locale.clone(),
            shared.audio_mode.clone(),
            if shared.daily_limit_minutes > 0 {
                shared.daily_limit_minutes
            } else {
                15
            },
        );
        profile.profile_completed = shared.profile_completed;
        profile.created_by_app = shared.created_by_app.clone();
        profile.linked_apps = shared.linked_apps.clone();
        profile.linked_to_current_app = shared.linked_to_current_app;
        profile
    }
}

/// Ensures a local IslandOfWord progress entry exists for a `child_id` (hydrating from
/// `edtech-identity-service` if this child was originally created in another EdTech app like AroundTheWorld).
async fn ensure_local_progress_for_child(state: &Arc<AppState>, child_id: &str) -> bool {
    {
        let data = state.data.read().unwrap();
        if data.profiles.contains_key(child_id) {
            return true;
        }
    }

    if let Some(base_url) = state.identity_service_url.as_deref() {
        if let Ok(Some(shared)) = identity_client::get_child(base_url, child_id).await {
            let initialized = merge_shared_with_local(&shared, None);
            {
                let mut data = state.data.write().unwrap();
                data.profiles.entry(child_id.to_string()).or_insert(initialized);
            }
            state.persist().await;
            return true;
        }
    }

    false
}

pub async fn list_profiles(State(state): State<Arc<AppState>>) -> Json<Vec<ProfileWithMasteryRes>> {
    if let Some(base_url) = state.identity_service_url.as_deref() {
        match identity_client::list_children(base_url).await {
            Ok(shared_list) => {
                let data = state.data.read().unwrap();
                let mut merged_list: Vec<ProfileWithMasteryRes> = shared_list
                    .iter()
                    .filter(|c| c.profile_completed && c.id != "guest-default")
                    .map(|shared| {
                        let profile =
                            merge_shared_with_local(shared, data.profiles.get(&shared.id));
                        let mastery = summarize_mastery(&profile.symbol_stats);
                        ProfileWithMasteryRes { profile, mastery }
                    })
                    .collect();
                merged_list.sort_by(|a, b| a.profile.name.cmp(&b.profile.name));
                return Json(merged_list);
            }
            Err(err) => {
                eprintln!(
                    "Warning: edtech-identity-service unavailable on list_profiles ({err}), using local store"
                );
            }
        }
    }

    let data = state.data.read().unwrap();
    let mut list: Vec<ProfileWithMasteryRes> = data
        .profiles
        .values()
        .cloned()
        .map(|profile| {
            let mastery = summarize_mastery(&profile.symbol_stats);
            ProfileWithMasteryRes { profile, mastery }
        })
        .collect();
    list.sort_by(|a, b| a.profile.name.cmp(&b.profile.name));
    Json(list)
}

pub async fn create_profile(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateProfileReq>,
) -> (StatusCode, Json<ProfileWithMasteryRes>) {
    let clean_name = if payload.name.trim().is_empty() {
        "Penjelajah".to_string()
    } else {
        payload.name.trim().to_string()
    };
    let clean_avatar = if payload.avatar_id.trim().is_empty() {
        default_avatar()
    } else {
        payload.avatar_id.trim().to_string()
    };
    let gender = normalize_gender(&payload.gender);
    let age_years = age_range_to_years(&payload.age_range);
    let ui_locale = payload
        .ui_locale
        .unwrap_or_else(|| "id".to_string());
    let audio_mode = payload
        .audio_mode
        .unwrap_or_else(|| "id".to_string());

    let mut canonical_id = Uuid::new_v4().to_string();
    let mut synced_locale = ui_locale.clone();
    let mut synced_audio_mode = audio_mode.clone();

    if let Some(base_url) = state.identity_service_url.as_deref() {
        let req_body = json!({
            "nickname": clean_name,
            "age_years": age_years,
            "gender": gender,
            "ui_locale": ui_locale,
            "audio_mode": audio_mode,
        });
        match identity_client::create_child(base_url, &req_body).await {
            Ok(shared) => {
                canonical_id = shared.id;
                synced_locale = shared.ui_locale;
                synced_audio_mode = shared.audio_mode;
            }
            Err(err) => {
                eprintln!(
                    "Warning: edtech-identity-service unavailable on create_profile ({err}), falling back to local store"
                );
            }
        }
    }

    let profile = new_default_profile(
        canonical_id.clone(),
        clean_name,
        clean_avatar,
        payload.age_range,
        age_years,
        gender,
        synced_locale,
        synced_audio_mode,
        15,
    );

    let mastery = summarize_mastery(&profile.symbol_stats);
    {
        let mut data = state.data.write().unwrap();
        data.profiles.insert(canonical_id, profile.clone());
    }
    state.persist().await;

    (
        StatusCode::CREATED,
        Json(ProfileWithMasteryRes { profile, mastery }),
    )
}

pub async fn get_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ProfileWithMasteryRes>, StatusCode> {
    if let Some(base_url) = state.identity_service_url.as_deref() {
        match identity_client::get_child(base_url, &child_id).await {
            Ok(Some(shared)) => {
                let (profile, inserted) = {
                    let mut data = state.data.write().unwrap();
                    let merged = merge_shared_with_local(&shared, data.profiles.get(&child_id));
                    let newly_inserted = if !data.profiles.contains_key(&child_id) {
                        data.profiles.insert(child_id.clone(), merged.clone());
                        true
                    } else {
                        false
                    };
                    (merged, newly_inserted)
                };
                if inserted {
                    state.persist().await;
                }
                let mastery = summarize_mastery(&profile.symbol_stats);
                return Ok(Json(ProfileWithMasteryRes { profile, mastery }));
            }
            Ok(None) => {
                // Fall through to check local store (offline-created profile)
            }
            Err(err) => {
                eprintln!(
                    "Warning: edtech-identity-service unavailable on get_profile ({err}), using local store"
                );
            }
        }
    }

    let data = state.data.read().unwrap();
    let profile = data
        .profiles
        .get(&child_id)
        .cloned()
        .ok_or(StatusCode::NOT_FOUND)?;
    let mastery = summarize_mastery(&profile.symbol_stats);
    Ok(Json(ProfileWithMasteryRes { profile, mastery }))
}

pub async fn update_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<UpdateProfileReq>,
) -> Result<Json<ProfileWithMasteryRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    if let Some(base_url) = state.identity_service_url.as_deref() {
        let mut patch = Map::new();
        if let Some(ref name) = payload.name {
            let trimmed = name.trim();
            if !trimmed.is_empty() {
                patch.insert("nickname".into(), Value::String(trimmed.to_string()));
            }
        }
        if let Some(ref age_range) = payload.age_range {
            patch.insert(
                "age_years".into(),
                Value::Number(age_range_to_years(age_range).into()),
            );
        }
        if let Some(ref gender) = payload.gender {
            patch.insert("gender".into(), Value::String(normalize_gender(gender)));
        }
        if let Some(ref ui_locale) = payload.ui_locale {
            patch.insert("ui_locale".into(), Value::String(ui_locale.clone()));
        }
        if let Some(ref audio_mode) = payload.audio_mode {
            patch.insert("audio_mode".into(), Value::String(audio_mode.clone()));
        }
        if let Some(limit) = payload.screen_time_limit_min {
            patch.insert("daily_limit_minutes".into(), Value::Number(limit.into()));
        }

        if !patch.is_empty() {
            if let Err(err) =
                identity_client::update_child(base_url, &child_id, &Value::Object(patch)).await
            {
                eprintln!(
                    "Warning: edtech-identity-service unavailable on update_profile ({err}), updating local store"
                );
            }
        }
    }

    let (updated, mastery) = {
        let mut data = state.data.write().unwrap();
        let profile = data
            .profiles
            .get_mut(&child_id)
            .ok_or(StatusCode::NOT_FOUND)?;

        if let Some(name) = payload.name {
            let trimmed = name.trim();
            if !trimmed.is_empty() {
                profile.name = trimmed.to_string();
            }
        }
        if let Some(avatar_id) = payload.avatar_id {
            if !avatar_id.trim().is_empty() {
                profile.avatar_id = avatar_id.trim().to_string();
            }
        }
        if let Some(age_range) = payload.age_range {
            profile.age_years = age_range_to_years(&age_range);
            profile.age_range = age_range;
        }
        if let Some(gender) = payload.gender {
            profile.gender = normalize_gender(&gender);
        }
        if let Some(ui_locale) = payload.ui_locale {
            profile.ui_locale = ui_locale;
        }
        if let Some(audio_mode) = payload.audio_mode {
            profile.audio_mode = audio_mode;
        }
        if let Some(active_island) = payload.active_island {
            profile.active_island = active_island;
        }
        if let Some(limit) = payload.screen_time_limit_min {
            profile.screen_time_limit_min = limit;
        }

        let updated = profile.clone();
        let mastery = summarize_mastery(&updated.symbol_stats);
        (updated, mastery)
    };
    state.persist().await;

    Ok(Json(ProfileWithMasteryRes {
        profile: updated,
        mastery,
    }))
}

pub async fn link_profile_app(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ProfileWithMasteryRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    let mut remote_shared: Option<SharedChildProfile> = None;
    if let Some(base_url) = state.identity_service_url.as_deref() {
        if let Ok(Some(shared)) = identity_client::link_child_app(base_url, &child_id).await {
            remote_shared = Some(shared);
        }
    }

    let updated = {
        let mut data = state.data.write().unwrap();
        let existing = data.profiles.get(&child_id).cloned().ok_or(StatusCode::NOT_FOUND)?;
        let mut merged = match remote_shared {
            Some(ref shared) => merge_shared_with_local(shared, Some(&existing)),
            None => existing,
        };
        merged.linked_to_current_app = Some(true);
        data.profiles.insert(child_id.clone(), merged.clone());
        merged
    };
    state.persist().await;

    let mastery = summarize_mastery(&updated.symbol_stats);
    Ok(Json(ProfileWithMasteryRes {
        profile: updated,
        mastery,
    }))
}

pub async fn delete_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> StatusCode {
    if child_id == "guest-default" {
        return StatusCode::BAD_REQUEST;
    }

    let mut deleted_remote = false;
    if let Some(base_url) = state.identity_service_url.as_deref() {
        match identity_client::delete_child(base_url, &child_id).await {
            Ok(deleted) => deleted_remote = deleted,
            Err(err) => {
                eprintln!(
                    "Warning: edtech-identity-service unavailable on delete_profile ({err}), deleting locally"
                );
            }
        }
    }

    let deleted_local = {
        let mut data = state.data.write().unwrap();
        data.profiles.remove(&child_id).is_some()
    };
    if deleted_local {
        state.persist().await;
    }

    if deleted_local || deleted_remote {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    }
}

pub async fn submit_session(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<SubmitSessionReq>,
) -> Result<Json<SubmitSessionRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    let (stars, completed_lessons, unlocked_stickers, mastery) = {
        let mut data = state.data.write().unwrap();
        let profile = data
            .profiles
            .get_mut(&child_id)
            .ok_or(StatusCode::NOT_FOUND)?;

        let wrong = payload.attempts.iter().filter(|a| !a.correct).count() as u32;
        let stars = compute_stars(wrong);
        let prev = *profile
            .completed_lessons
            .get(&payload.lesson_id)
            .unwrap_or(&0);
        profile
            .completed_lessons
            .insert(payload.lesson_id.clone(), prev.max(stars));

        apply_attempts(&mut profile.symbol_stats, &payload.attempts);

        if let Some(sticker) = payload.reward_sticker {
            if !sticker.is_empty() && !profile.unlocked_stickers.contains(&sticker) {
                profile.unlocked_stickers.push(sticker);
            }
        }
        if let Some(tip) = payload.offline_tip {
            if !tip.is_empty() {
                profile.last_offline_tip = tip;
            }
        }

        let mastery = summarize_mastery(&profile.symbol_stats);
        let completed_lessons = profile.completed_lessons.clone();
        let unlocked_stickers = profile.unlocked_stickers.clone();
        (stars, completed_lessons, unlocked_stickers, mastery)
    };
    state.persist().await;

    Ok(Json(SubmitSessionRes {
        lesson_id: payload.lesson_id,
        stars,
        completed_lessons,
        unlocked_stickers,
        mastery,
    }))
}

pub async fn unlock_sticker(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<UnlockStickerReq>,
) -> Result<Json<PulaukuRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    let res = {
        let mut data = state.data.write().unwrap();
        let profile = data
            .profiles
            .get_mut(&child_id)
            .ok_or(StatusCode::NOT_FOUND)?;

        if !payload.sticker_id.is_empty() && !profile.unlocked_stickers.contains(&payload.sticker_id) {
            profile.unlocked_stickers.push(payload.sticker_id);
        }

        PulaukuRes {
            unlocked_stickers: profile.unlocked_stickers.clone(),
            placed_stickers: profile.placed_stickers.clone(),
        }
    };
    state.persist().await;
    Ok(Json(res))
}

pub async fn get_pulauku(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<PulaukuRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    let data = state.data.read().unwrap();
    let profile = data.profiles.get(&child_id).ok_or(StatusCode::NOT_FOUND)?;
    Ok(Json(PulaukuRes {
        unlocked_stickers: profile.unlocked_stickers.clone(),
        placed_stickers: profile.placed_stickers.clone(),
    }))
}

pub async fn save_pulauku(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
    Json(payload): Json<SavePulaukuReq>,
) -> Result<Json<PulaukuRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    let res = {
        let mut data = state.data.write().unwrap();
        let profile = data
            .profiles
            .get_mut(&child_id)
            .ok_or(StatusCode::NOT_FOUND)?;

        profile.placed_stickers = payload.placed_stickers;

        PulaukuRes {
            unlocked_stickers: profile.unlocked_stickers.clone(),
            placed_stickers: profile.placed_stickers.clone(),
        }
    };
    state.persist().await;
    Ok(Json(res))
}

pub async fn parent_report(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ParentReportRes>, StatusCode> {
    if !ensure_local_progress_for_child(&state, &child_id).await {
        return Err(StatusCode::NOT_FOUND);
    }

    let data = state.data.read().unwrap();
    let profile = data.profiles.get(&child_id).ok_or(StatusCode::NOT_FOUND)?;
    let total_stars: u32 = profile.completed_lessons.values().map(|&s| s as u32).sum();

    Ok(Json(ParentReportRes {
        child_id: profile.id.clone(),
        name: profile.name.clone(),
        age_range: profile.age_range.clone(),
        gender: profile.gender.clone(),
        completed_count: profile.completed_lessons.len(),
        total_stars,
        unlocked_stickers_count: profile.unlocked_stickers.len(),
        screen_time_limit_min: profile.screen_time_limit_min,
        mastery: summarize_mastery(&profile.symbol_stats),
        offline_tip: profile.last_offline_tip.clone(),
    }))
}

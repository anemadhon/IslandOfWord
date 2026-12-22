use crate::domain::adaptive::{apply_attempts, compute_stars, summarize_mastery};
use crate::models::{
    ChildProfile, CreateProfileReq, ParentReportRes, PlacedSticker, ProfileWithMasteryRes,
    PulaukuRes, SavePulaukuReq, SubmitSessionReq, SubmitSessionRes, UnlockStickerReq,
    UpdateProfileReq,
};
use crate::state::AppState;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use std::collections::HashMap;
use std::sync::Arc;
use uuid::Uuid;

pub async fn list_profiles(State(state): State<Arc<AppState>>) -> Json<Vec<ProfileWithMasteryRes>> {
    let data = state.data.read().unwrap();
    let list = data
        .profiles
        .values()
        .cloned()
        .map(|profile| {
            let mastery = summarize_mastery(&profile.symbol_stats);
            ProfileWithMasteryRes { profile, mastery }
        })
        .collect();
    Json(list)
}

pub async fn create_profile(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateProfileReq>,
) -> (StatusCode, Json<ProfileWithMasteryRes>) {
    let id = Uuid::new_v4().to_string();
    let profile = ChildProfile {
        id: id.clone(),
        name: if payload.name.trim().is_empty() {
            "Penjelajah".to_string()
        } else {
            payload.name.trim().to_string()
        },
        avatar_id: if payload.avatar_id.trim().is_empty() {
            "turtle".to_string()
        } else {
            payload.avatar_id.trim().to_string()
        },
        age_range: payload.age_range,
        // Enforce step-by-step progression starting at Pulau 1
        active_island: "pulau-1".to_string(),
        screen_time_limit_min: 15,
        completed_lessons: HashMap::new(),
        unlocked_stickers: vec!["apel".to_string()],
        placed_stickers: vec![PlacedSticker {
            uid: "init-apel".to_string(),
            id: "apel".to_string(),
            x: 24,
            y: 66,
        }],
        symbol_stats: HashMap::new(),
        last_offline_tip:
            "Ajak anak menunjuk benda di rumah yang diawali bunyi A, I, U, E, atau O (misalnya: apel, ibu, uang, ember, obat)."
                .to_string(),
    };

    let mastery = summarize_mastery(&profile.symbol_stats);
    {
        let mut data = state.data.write().unwrap();
        data.profiles.insert(id, profile.clone());
        state.persist_locked(&data);
    }

    (
        StatusCode::CREATED,
        Json(ProfileWithMasteryRes { profile, mastery }),
    )
}

pub async fn get_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ProfileWithMasteryRes>, StatusCode> {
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
        profile.age_range = age_range;
    }
    if let Some(active_island) = payload.active_island {
        profile.active_island = active_island;
    }
    if let Some(limit) = payload.screen_time_limit_min {
        profile.screen_time_limit_min = limit;
    }

    let updated = profile.clone();
    let mastery = summarize_mastery(&updated.symbol_stats);
    state.persist_locked(&data);

    Ok(Json(ProfileWithMasteryRes {
        profile: updated,
        mastery,
    }))
}

pub async fn delete_profile(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> StatusCode {
    let mut data = state.data.write().unwrap();
    if data.profiles.remove(&child_id).is_some() {
        state.persist_locked(&data);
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
    state.persist_locked(&data);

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
    let mut data = state.data.write().unwrap();
    let profile = data
        .profiles
        .get_mut(&child_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    if !payload.sticker_id.is_empty() && !profile.unlocked_stickers.contains(&payload.sticker_id) {
        profile.unlocked_stickers.push(payload.sticker_id);
    }

    let res = PulaukuRes {
        unlocked_stickers: profile.unlocked_stickers.clone(),
        placed_stickers: profile.placed_stickers.clone(),
    };
    state.persist_locked(&data);
    Ok(Json(res))
}

pub async fn get_pulauku(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<PulaukuRes>, StatusCode> {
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
    let mut data = state.data.write().unwrap();
    let profile = data
        .profiles
        .get_mut(&child_id)
        .ok_or(StatusCode::NOT_FOUND)?;

    profile.placed_stickers = payload.placed_stickers;

    let res = PulaukuRes {
        unlocked_stickers: profile.unlocked_stickers.clone(),
        placed_stickers: profile.placed_stickers.clone(),
    };
    state.persist_locked(&data);
    Ok(Json(res))
}

pub async fn parent_report(
    State(state): State<Arc<AppState>>,
    Path(child_id): Path<String>,
) -> Result<Json<ParentReportRes>, StatusCode> {
    let data = state.data.read().unwrap();
    let profile = data.profiles.get(&child_id).ok_or(StatusCode::NOT_FOUND)?;
    let total_stars: u32 = profile.completed_lessons.values().map(|&s| s as u32).sum();

    Ok(Json(ParentReportRes {
        child_id: profile.id.clone(),
        name: profile.name.clone(),
        age_range: profile.age_range.clone(),
        completed_count: profile.completed_lessons.len(),
        total_stars,
        unlocked_stickers_count: profile.unlocked_stickers.len(),
        screen_time_limit_min: profile.screen_time_limit_min,
        mastery: summarize_mastery(&profile.symbol_stats),
        offline_tip: profile.last_offline_tip.clone(),
    }))
}

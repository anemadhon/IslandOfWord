use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use http_body_util::BodyExt;
use island_of_word_api::{
    api::build_router,
    state::AppState,
    storage::{EmbeddedCurriculumRepository, InMemoryStateRepository},
};
use serde_json::{json, Value};
use std::sync::Arc;
use tower::ServiceExt;

fn test_app() -> axum::Router {
    let catalog_repo = Arc::new(EmbeddedCurriculumRepository::load_embedded());
    let state_repo = Arc::new(InMemoryStateRepository::new());
    let state = Arc::new(AppState::with_repositories(catalog_repo, state_repo));
    build_router(state)
}

async fn json_body(res: axum::response::Response) -> Value {
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    serde_json::from_slice(&bytes).unwrap()
}

#[tokio::test]
async fn health_and_ready_report_catalog_and_storage() {
    let app = test_app();

    let health_res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/v1/health")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(health_res.status(), StatusCode::OK);
    let health = json_body(health_res).await;
    assert_eq!(health["status"], "ok");
    assert_eq!(health["service"], "island-of-word-api");
    assert_eq!(health["mascot"], "tutu");
    assert_eq!(health["storage"], "memory");

    let live_res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/health/live")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(live_res.status(), StatusCode::OK);

    let ready_res = app
        .oneshot(
            Request::builder()
                .uri("/ready")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(ready_res.status(), StatusCode::OK);
    let ready = json_body(ready_res).await;
    assert_eq!(ready["status"], "ready");
    assert_eq!(ready["islands_loaded"], 4);
    assert_eq!(ready["stories_loaded"], 4);
    assert_eq!(ready["catalog_backend"], "embedded-curriculum");
    assert_eq!(ready["storage_backend"], "memory");
}

#[tokio::test]
async fn curriculum_manifest_and_islands_endpoints() {
    let app = test_app();

    let manifest_res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/v1/curriculum/manifest")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(manifest_res.status(), StatusCode::OK);
    let manifest = json_body(manifest_res).await;
    assert_eq!(manifest["mascot"], "tutu");
    assert_eq!(manifest["totalLessons"], 20);
    assert_eq!(manifest["islands"].as_array().unwrap().len(), 4);

    for island_id in ["pulau-1", "pulau-2", "pulau-3", "pulau-4"] {
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri(format!("/api/v1/curriculum/islands/{island_id}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
    }

    let stories_res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/v1/curriculum/stories")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(stories_res.status(), StatusCode::OK);
    assert_eq!(json_body(stories_res).await.as_array().unwrap().len(), 4);

    let missing_res = app
        .oneshot(
            Request::builder()
                .uri("/api/v1/curriculum/islands/pulau-99")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(missing_res.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn full_profile_session_pulauku_and_parent_report_lifecycle() {
    let app = test_app();

    // 1. Create profile
    let create_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/profiles")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "name": "Aira",
                        "avatar_id": "turtle",
                        "age_range": "4-5"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(create_res.status(), StatusCode::CREATED);
    let created = json_body(create_res).await;
    let child_id = created["id"].as_str().unwrap().to_string();
    assert_eq!(created["name"], "Aira");
    assert_eq!(created["active_island"], "pulau-1");

    // 2. Submit lesson session with adaptive attempts
    let sess_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri(format!("/api/v1/profiles/{child_id}/sessions"))
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "lesson_id": "1.1",
                        "reward_sticker": "ikan",
                        "offline_tip": "Sebutkan benda berawalan huruf A dan I di rumah.",
                        "attempts": [
                            { "symbol": "a", "correct": true },
                            { "symbol": "a", "correct": true },
                            { "symbol": "i", "correct": false },
                            { "symbol": "i", "correct": false },
                            { "symbol": "i", "correct": true }
                        ]
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(sess_res.status(), StatusCode::OK);
    let sess = json_body(sess_res).await;
    assert_eq!(sess["stars"], 2);
    assert_eq!(sess["mastery"]["mastered"], json!(["a"]));
    assert_eq!(sess["mastery"]["needs_practice"], json!(["i"]));
    assert!(sess["unlocked_stickers"]
        .as_array()
        .unwrap()
        .iter()
        .any(|s| s == "ikan"));

    // 3. Save Pulauku sticker layout
    let save_pulauku_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("PUT")
                .uri(format!("/api/v1/profiles/{child_id}/pulauku"))
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "placed_stickers": [
                            { "uid": "s-1", "id": "apel", "x": 30, "y": 55 },
                            { "uid": "s-2", "id": "ikan", "x": 62, "y": 70 }
                        ]
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(save_pulauku_res.status(), StatusCode::OK);
    assert_eq!(
        json_body(save_pulauku_res).await["placed_stickers"]
            .as_array()
            .unwrap()
            .len(),
        2
    );

    // 4. Parent report reflects stars, stickers, and mastery
    let report_res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri(format!("/api/v1/profiles/{child_id}/parent-report"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(report_res.status(), StatusCode::OK);
    let report = json_body(report_res).await;
    assert_eq!(report["name"], "Aira");
    assert_eq!(report["completed_count"], 1);
    assert_eq!(report["total_stars"], 2);
    assert_eq!(report["unlocked_stickers_count"], 2);
    assert_eq!(report["mastery"]["mastered"], json!(["a"]));
    assert_eq!(report["mastery"]["needs_practice"], json!(["i"]));

    // 5. Delete profile -> 204, subsequent GET -> 404
    let del_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("DELETE")
                .uri(format!("/api/v1/profiles/{child_id}"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(del_res.status(), StatusCode::NO_CONTENT);

    let missing_res = app
        .oneshot(
            Request::builder()
                .uri(format!("/api/v1/profiles/{child_id}"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(missing_res.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn multi_child_profiles_bind_independent_progress_and_gender() {
    let app = test_app();

    let create_girl = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/profiles")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "name": "Nadia",
                        "avatar_id": "turtle",
                        "age_range": "3-4",
                        "gender": "girl"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(create_girl.status(), StatusCode::CREATED);
    let girl = json_body(create_girl).await;
    let girl_id = girl["id"].as_str().unwrap().to_string();
    assert_eq!(girl["gender"], "girl");
    assert_eq!(girl["age_years"], 4);

    let create_boy = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/profiles")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "name": "Rafa",
                        "avatar_id": "dolphin",
                        "age_range": "5-6",
                        "gender": "boy"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(create_boy.status(), StatusCode::CREATED);
    let boy = json_body(create_boy).await;
    let boy_id = boy["id"].as_str().unwrap().to_string();
    assert_eq!(boy["gender"], "boy");
    assert_eq!(boy["age_years"], 6);

    // Submit session only for girl
    let _ = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri(format!("/api/v1/profiles/{girl_id}/sessions"))
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "lesson_id": "1.1",
                        "reward_sticker": "ikan",
                        "attempts": [{ "symbol": "a", "correct": true }]
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();

    // Boy's report must remain completely isolated (0 stars, 0 completed)
    let boy_report = app
        .clone()
        .oneshot(
            Request::builder()
                .uri(format!("/api/v1/profiles/{boy_id}/parent-report"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let boy_json = json_body(boy_report).await;
    assert_eq!(boy_json["gender"], "boy");
    assert_eq!(boy_json["completed_count"], 0);
    assert_eq!(boy_json["total_stars"], 0);

    // Deleting guest-default must be rejected
    let del_default = app
        .oneshot(
            Request::builder()
                .method("DELETE")
                .uri("/api/v1/profiles/guest-default")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(del_default.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn postgres_state_repository_persists_across_reloads() {
    let db_url = std::env::var("TEST_DATABASE_URL")
        .or_else(|_| std::env::var("DATABASE_URL"))
        .unwrap_or_default();
    if db_url.trim().is_empty() {
        return;
    }

    use island_of_word_api::storage::{EmbeddedCurriculumRepository, PostgresStateRepository};

    let repo = Arc::new(
        PostgresStateRepository::connect(&db_url, None, true)
            .await
            .expect("connect islandofword postgres repo"),
    );
    let state = Arc::new(
        AppState::with_identity_url_async(
            Arc::new(EmbeddedCurriculumRepository::load_embedded()),
            repo,
            None,
        )
        .await,
    );
    let app = build_router(state);

    // Create two children to also verify Composite PK (child_id, uid) on default "init-apel" sticker
    let mut created_ids = Vec::new();
    for (name, gender) in [("PGKidOne", "girl"), ("PGKidTwo", "boy")] {
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/profiles")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        json!({
                            "name": name,
                            "avatar_id": "turtle",
                            "age_range": "4-5",
                            "gender": gender
                        })
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::CREATED);
        let id = json_body(res).await["id"].as_str().unwrap().to_string();
        created_ids.push(id);
    }

    let first_id = &created_ids[0];
    let sess_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri(format!("/api/v1/profiles/{first_id}/sessions"))
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({
                        "lesson_id": "1.1",
                        "reward_sticker": "ikan",
                        "offline_tip": "Latihan huruf A",
                        "attempts": [
                            {"symbol": "a", "correct": true},
                            {"symbol": "i", "correct": false}
                        ]
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(sess_res.status(), StatusCode::OK);

    // Reload fresh AppState from PostgreSQL to confirm persistence across restarts
    let repo2 = Arc::new(
        PostgresStateRepository::connect(&db_url, None, true)
            .await
            .expect("reconnect islandofword postgres repo"),
    );
    let state2 = Arc::new(
        AppState::with_identity_url_async(
            Arc::new(EmbeddedCurriculumRepository::load_embedded()),
            repo2,
            None,
        )
        .await,
    );
    let app2 = build_router(state2);

    let report_res = app2
        .clone()
        .oneshot(
            Request::builder()
                .uri(format!("/api/v1/profiles/{first_id}/parent-report"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(report_res.status(), StatusCode::OK);
    let report = json_body(report_res).await;
    assert_eq!(report["completed_count"], 1);
    assert_eq!(report["total_stars"], 3);
    assert_eq!(report["mastery"]["mastered"], json!(["a"]));
    assert_eq!(report["mastery"]["needs_practice"], json!(["i"]));

    // Cleanup test children
    for cid in created_ids {
        let _ = app2
            .clone()
            .oneshot(
                Request::builder()
                    .method("DELETE")
                    .uri(format!("/api/v1/profiles/{cid}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
    }
}

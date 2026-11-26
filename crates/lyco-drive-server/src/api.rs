//! Strongly typed Axum JSON API (zero HTML/UI in backend) for the Web 3D frontend.

use std::sync::Arc;

use axum::extract::State;
use axum::http::{HeaderValue, Method, StatusCode};
use axum::routing::{get, post};
use axum::{Json, Router};
use lyco_drive_core::cockpit::CockpitState;
use lyco_drive_core::exam::{JudgeOutcome, RuleCatalog};
use lyco_drive_core::gesture::GestureCatalog;
use lyco_drive_core::scene::DriverAction;
use serde::{Deserialize, Serialize};

const DEFAULT_RULES_TOML: &str = include_str!("../../../config/rules.toml");
const DEFAULT_GESTURES_TOML: &str = include_str!("../../../config/gestures.toml");

#[derive(Clone)]
pub struct AppState {
    pub rules: Arc<RuleCatalog>,
    pub gestures: Arc<GestureCatalog>,
}

/// Strongly typed judge request DTO (`deny_unknown_fields` zero-trust boundary).
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct JudgeRequest {
    pub scenario_id: String,
    pub action: DriverAction,
    pub cockpit: CockpitState,
}

#[derive(Debug, Serialize)]
pub struct ErrorBody {
    pub code: &'static str,
    pub message: String,
}

pub fn load_rules() -> Result<RuleCatalog, String> {
    toml::from_str(DEFAULT_RULES_TOML).map_err(|e| format!("[E_RULES_TOML] {e}"))
}

pub fn load_gestures() -> Result<GestureCatalog, String> {
    toml::from_str(DEFAULT_GESTURES_TOML).map_err(|e| format!("[E_GESTURES_TOML] {e}"))
}

pub fn build_router(state: AppState) -> Router {
    Router::new()
        .route("/api/scenarios", get(get_scenarios))
        .route("/api/gestures", get(get_gestures))
        .route("/api/judge", post(post_judge))
        .with_state(state)
        .layer(axum::middleware::from_fn(cors_local_dev))
}

async fn cors_local_dev(
    req: axum::extract::Request,
    next: axum::middleware::Next,
) -> axum::response::Response {
    if req.method() == Method::OPTIONS {
        let mut res = axum::response::Response::new(axum::body::Body::empty());
        *res.status_mut() = StatusCode::NO_CONTENT;
        attach_cors_headers(res.headers_mut());
        return res;
    }
    let mut res = next.run(req).await;
    attach_cors_headers(res.headers_mut());
    res
}

fn attach_cors_headers(headers: &mut axum::http::HeaderMap) {
    headers.insert("access-control-allow-origin", HeaderValue::from_static("*"));
    headers.insert(
        "access-control-allow-methods",
        HeaderValue::from_static("GET, POST, OPTIONS"),
    );
    headers.insert(
        "access-control-allow-headers",
        HeaderValue::from_static("content-type"),
    );
}

async fn get_scenarios(State(state): State<AppState>) -> Json<RuleCatalog> {
    Json((*state.rules).clone())
}

async fn get_gestures(State(state): State<AppState>) -> Json<GestureCatalog> {
    Json((*state.gestures).clone())
}

async fn post_judge(
    State(state): State<AppState>,
    Json(req): Json<JudgeRequest>,
) -> Result<Json<JudgeOutcome>, (StatusCode, Json<ErrorBody>)> {
    state
        .rules
        .evaluate(&req.scenario_id, req.action, &req.cockpit)
        .map(Json)
        .map_err(|e| {
            (
                StatusCode::BAD_REQUEST,
                Json(ErrorBody {
                    code: "E_JUDGE",
                    message: e.to_string(),
                }),
            )
        })
}

pub async fn serve_http(port: u16) -> Result<(), String> {
    let state = AppState {
        rules: Arc::new(load_rules()?),
        gestures: Arc::new(load_gestures()?),
    };
    let app = build_router(state);
    let addr = format!("127.0.0.1:{port}");
    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .map_err(|e| format!("[E_BIND] failed binding {addr}: {e}"))?;
    eprintln!("[ldrive] API listening on http://{addr}");
    axum::serve(listener, app)
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await
        .map_err(|e| format!("[E_SERVE] {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bundled_rules_and_gestures_parse_cleanly() {
        let rules = load_rules().expect("rules.toml");
        let gestures = load_gestures().expect("gestures.toml");
        assert!(rules.scenarios.len() >= 5);
        assert_eq!(gestures.gestures.len(), 8);
    }
}

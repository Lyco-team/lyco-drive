//! Four-surface `#[derive(App)]` commands for `ldrive` (CLI + MCP AI driving coach).

use std::time::Instant;

use lilyco::prelude::*;
use lyco_drive_core::cockpit::CockpitState;
use lyco_drive_core::scene::DriverAction;
use serde_json::Value;

use crate::api;

#[derive(App)]
#[app(
    name = "scenarios",
    run = "run_scenarios",
    safety = "t0",
    about = "List all externalized Chinese traffic-law exam scenarios from config/rules.toml with expected actions, lighting rules, and legal citations. Read-only (safety T0)."
)]
pub struct ScenariosCmd {}

fn run_scenarios(_app: &ScenariosCmd, ctx: &Context) -> Result<Value, AppError> {
    let start = Instant::now();
    let rules = api::load_rules().map_err(AppError::Runtime)?;
    let result = serde_json::to_value(&rules).map_err(|e| AppError::Runtime(e.to_string()))?;
    ctx.done(result.clone(), start.elapsed().as_millis() as u64);
    Ok(result)
}

#[derive(App)]
#[app(
    name = "gestures",
    run = "run_gestures",
    safety = "t0",
    about = "List all 8 standard Chinese traffic police hand gestures with bilingual names and meanings from config/gestures.toml. Read-only (safety T0)."
)]
pub struct GesturesCmd {}

fn run_gestures(_app: &GesturesCmd, ctx: &Context) -> Result<Value, AppError> {
    let start = Instant::now();
    let gestures = api::load_gestures().map_err(AppError::Runtime)?;
    let result = serde_json::to_value(&gestures).map_err(|e| AppError::Runtime(e.to_string()))?;
    ctx.done(result.clone(), start.elapsed().as_millis() as u64);
    Ok(result)
}

#[derive(App)]
#[app(
    name = "judge",
    run = "run_judge",
    safety = "t0",
    about = "Evaluate a driver's maneuver and cockpit lighting/safety state against a named traffic-law scenario and return pass/fail, deducted points, violations, and law citation. Read-only (safety T0)."
)]
pub struct JudgeCmd {
    /// Scenario ID from rules.toml (e.g. police-stop-over-green, night-passing-meeting).
    pub scenario: String,
    /// Driver action: proceed, stop, yield_stop, turn_left, turn_right, pull_over.
    pub action: String,
    /// Whether low-beam headlights are enabled.
    pub low_beam: bool,
    /// Whether high-beam headlights are enabled.
    pub high_beam: bool,
}

fn run_judge(app: &JudgeCmd, ctx: &Context) -> Result<Value, AppError> {
    let start = Instant::now();
    let rules = api::load_rules().map_err(AppError::Runtime)?;
    let action = parse_action(&app.action)?;
    let mut cockpit = CockpitState::default();
    cockpit.lights.low_beam = app.low_beam;
    cockpit.lights.high_beam = app.high_beam;

    let outcome = rules
        .evaluate(&app.scenario, action, &cockpit)
        .map_err(|e| AppError::InvalidInput(e.to_string()))?;
    let result = serde_json::to_value(&outcome).map_err(|e| AppError::Runtime(e.to_string()))?;
    ctx.done(result.clone(), start.elapsed().as_millis() as u64);
    Ok(result)
}

fn parse_action(raw: &str) -> Result<DriverAction, AppError> {
    match raw {
        "proceed" => Ok(DriverAction::Proceed),
        "stop" => Ok(DriverAction::Stop),
        "yield_stop" => Ok(DriverAction::YieldStop),
        "turn_left" => Ok(DriverAction::TurnLeft),
        "turn_right" => Ok(DriverAction::TurnRight),
        "pull_over" => Ok(DriverAction::PullOver),
        other => Err(AppError::InvalidInput(format!(
            "unknown action `{other}`; expected proceed|stop|yield_stop|turn_left|turn_right|pull_over"
        ))),
    }
}

#[derive(App)]
#[app(
    name = "serve",
    run = "run_serve",
    safety = "t1",
    about = "Start the local Axum HTTP JSON API server on 127.0.0.1 for the Web 3D driving simulator frontend. Binds a local TCP port (safety T1)."
)]
pub struct ServeCmd {
    /// Local TCP port to bind (default 4310).
    #[arg(default = 4310)]
    pub port: u16,
}

fn run_serve(app: &ServeCmd, _ctx: &Context) -> Result<Value, AppError> {
    let rt = tokio::runtime::Runtime::new().map_err(|e| AppError::Runtime(e.to_string()))?;
    rt.block_on(api::serve_http(app.port))
        .map_err(AppError::Runtime)?;
    Ok(serde_json::json!({ "stopped": true }))
}

//! Strongly typed vehicle cockpit instruments, lights, gear, and safety controls.

use serde::{Deserialize, Serialize};

/// Transmission gear selector.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Gear {
    P,
    R,
    N,
    D,
}

/// Vehicle lighting state (grouped to obey Rule of 4).
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct LightState {
    pub low_beam: bool,
    pub high_beam: bool,
    pub left_turn: bool,
    pub right_turn: bool,
}

/// Auxiliary warning & visibility controls.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct AuxLights {
    pub hazard: bool,
    pub fog: bool,
    pub position: bool,
    pub wipers: bool,
}

/// Primary vehicle safety & telemetry state.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SafetyTelemetry {
    pub seatbelt_fastened: bool,
    pub handbrake_engaged: bool,
    pub gear: Gear,
    pub speed_kmh: u16,
}

impl Default for SafetyTelemetry {
    fn default() -> Self {
        Self {
            seatbelt_fastened: true,
            handbrake_engaged: false,
            gear: Gear::D,
            speed_kmh: 30,
        }
    }
}

/// Full cockpit snapshot submitted by the 3D frontend or MCP agent.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CockpitState {
    pub lights: LightState,
    pub aux: AuxLights,
    pub telemetry: SafetyTelemetry,
}

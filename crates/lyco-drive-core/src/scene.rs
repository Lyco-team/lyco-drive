//! Traffic signal, crosswalk, and driver action models.

use serde::{Deserialize, Serialize};

/// Traffic light phase at an intersection.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TrafficSignal {
    Red,
    Yellow,
    Green,
}

/// High-level driving maneuver submitted by the learner.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DriverAction {
    Proceed,
    Stop,
    YieldStop,
    TurnLeft,
    TurnRight,
    PullOver,
}

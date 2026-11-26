//! Standard 8 Chinese traffic police hand gesture models (`config/gestures.toml`).

use alloc::string::String;
use alloc::vec::Vec;
use serde::{Deserialize, Serialize};

/// Standard 8 traffic police hand gestures (+ None).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PoliceGesture {
    None,
    Stop,
    Straight,
    LeftTurn,
    LeftWait,
    RightTurn,
    LaneChange,
    SlowDown,
    PullOver,
}

/// Externalized gesture catalog root (`config/gestures.toml`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GestureCatalog {
    pub version: u32,
    pub gestures: Vec<GestureSpec>,
}

/// Single gesture metadata entry (5 fields map 1:1 to `config/gestures.toml` DTO).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GestureSpec {
    pub id: PoliceGesture,
    pub name_zh: String,
    pub name_en: String,
    pub meaning_zh: String,
    pub meaning_en: String,
}

#![no_std]

//! Pure `no_std + alloc` traffic-law & driving-school exam core for `lyco-drive`.

extern crate alloc;

use alloc::string::String;
use serde::{Deserialize, Serialize};
use thiserror::Error;

pub mod cockpit;
pub mod exam;
pub mod gesture;
pub mod scene;

/// Structured domain error type (zero panics, explicit codes).
#[derive(Debug, Error, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum DriveCoreError {
    #[error("[E_SCENARIO] scenario `{0}` not found")]
    ScenarioNotFound(String),

    #[error("[E_GESTURE] unknown police gesture `{0}`")]
    UnknownGesture(String),
}

//! Pure `no_std + alloc` traffic-law scenario evaluation and 100-point scoring engine.

use alloc::string::{String, ToString};
use alloc::vec::Vec;
use serde::{Deserialize, Serialize};

use crate::cockpit::CockpitState;
use crate::gesture::PoliceGesture;
use crate::scene::{DriverAction, TrafficSignal};
use crate::DriveCoreError;

/// Externalized scenario catalog root (`config/rules.toml`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RuleCatalog {
    pub version: u32,
    pub scenarios: Vec<ScenarioRule>,
}

/// Externalized scenario & law rule DTO (directly mirrors `config/rules.toml` schema).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ScenarioRule {
    pub id: String,
    pub title_zh: String,
    pub title_en: String,
    pub law_ref: String,
    pub deduct_points: u8,
    pub signal: TrafficSignal,
    pub gesture: PoliceGesture,
    pub pedestrian_on_crosswalk: bool,
    pub expected_action: DriverAction,
    pub required_low_beam: bool,
    pub forbid_high_beam: bool,
    pub required_hazard: bool,
    pub required_left_turn: bool,
    pub required_right_turn: bool,
    pub explanation_zh: String,
    pub explanation_en: String,
}

/// Strongly typed judgment result returned to Web 3D UI and MCP AI coach.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct JudgeOutcome {
    pub passed: bool,
    pub deducted: u8,
    pub violations: Vec<String>,
    pub law_ref: String,
}

impl RuleCatalog {
    /// Evaluates a learner's `DriverAction` and `CockpitState` against a named scenario.
    pub fn evaluate(
        &self,
        scenario_id: &str,
        action: DriverAction,
        cockpit: &CockpitState,
    ) -> Result<JudgeOutcome, DriveCoreError> {
        let rule = self
            .scenarios
            .iter()
            .find(|s| s.id == scenario_id)
            .ok_or_else(|| DriveCoreError::ScenarioNotFound(scenario_id.to_string()))?;

        let mut violations = Vec::new();
        if !cockpit.telemetry.seatbelt_fastened {
            violations.push("未系安全带（扣 100 分）".to_string());
        }
        if action != rule.expected_action {
            violations.push(alloc::format!(
                "通行操作错误：预期 {:?}，实际 {:?}",
                rule.expected_action,
                action
            ));
        }
        check_lighting_rules(rule, cockpit, &mut violations);

        let passed = violations.is_empty();
        let deducted = if passed { 0 } else { rule.deduct_points };
        Ok(JudgeOutcome {
            passed,
            deducted,
            violations,
            law_ref: rule.law_ref.clone(),
        })
    }
}

fn check_lighting_rules(
    rule: &ScenarioRule,
    cockpit: &CockpitState,
    violations: &mut Vec<String>,
) {
    if rule.required_low_beam && !cockpit.lights.low_beam {
        violations.push("未按规定开启近光灯".to_string());
    }
    if rule.forbid_high_beam && cockpit.lights.high_beam {
        violations.push("违规使用远光灯".to_string());
    }
    if rule.required_hazard && !cockpit.aux.hazard {
        violations.push("未按规定开启危险报警闪光灯（双闪）".to_string());
    }
    if rule.required_left_turn && !cockpit.lights.left_turn {
        violations.push("左转未提前开启左转向灯".to_string());
    }
    if rule.required_right_turn && !cockpit.lights.right_turn {
        violations.push("右转/靠边停车未开启右转向灯".to_string());
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use alloc::vec;

    fn sample_catalog() -> RuleCatalog {
        RuleCatalog {
            version: 1,
            scenarios: vec![ScenarioRule {
                id: String::from("police-stop-over-green"),
                title_zh: String::from("绿灯遇交警停止"),
                title_en: String::from("Green + Police Stop"),
                law_ref: String::from("《道路交通安全法》第三十八条"),
                deduct_points: 100,
                signal: TrafficSignal::Green,
                gesture: PoliceGesture::Stop,
                pedestrian_on_crosswalk: false,
                expected_action: DriverAction::Stop,
                required_low_beam: false,
                forbid_high_beam: true,
                required_hazard: false,
                required_left_turn: false,
                required_right_turn: false,
                explanation_zh: String::from("交警手势优先于信号灯"),
                explanation_en: String::from("Police gesture overrides traffic light"),
            }],
        }
    }

    #[test]
    fn passes_when_driver_obeys_police_stop_over_green() {
        let cat = sample_catalog();
        let cockpit = CockpitState::default();
        let res = cat
            .evaluate("police-stop-over-green", DriverAction::Stop, &cockpit)
            .expect("evaluate");
        assert!(res.passed);
        assert_eq!(res.deducted, 0);
    }

    #[test]
    fn deducts_points_when_ignoring_police_stop_or_high_beam() {
        let cat = sample_catalog();
        let mut cockpit = CockpitState::default();
        cockpit.lights.high_beam = true;
        let res = cat
            .evaluate("police-stop-over-green", DriverAction::Proceed, &cockpit)
            .expect("evaluate");
        assert!(!res.passed);
        assert_eq!(res.deducted, 100);
        assert_eq!(res.violations.len(), 2);
    }
}

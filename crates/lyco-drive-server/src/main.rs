//! `ldrive` — lilyco CLI/MCP + Axum typed API binary for `lyco-drive`.

mod api;
mod commands;

use std::sync::Arc;

use lilyco::prelude::*;

pub fn build_registry_with_policy(policy: Arc<dyn SafetyPolicy>) -> Registry {
    let mut reg = Registry::new().with_policy(policy);
    let cmds = vec![
        RegisteredCommand::from_app::<commands::ScenariosCmd>(),
        RegisteredCommand::from_app::<commands::GesturesCmd>(),
        RegisteredCommand::from_app::<commands::JudgeCmd>(),
        RegisteredCommand::from_app::<commands::ServeCmd>(),
    ];
    for cmd in cmds {
        if let Err(err) = reg.register(cmd) {
            eprintln!("[E_REGISTRY] failed to register command: {err}");
        }
    }
    reg
}

fn policy_for(backend: lilyco::Backend) -> Arc<dyn SafetyPolicy> {
    match backend {
        lilyco::Backend::Mcp => Arc::new(DenyElevated),
        #[allow(unreachable_patterns)]
        _ => Arc::new(Interactive),
    }
}

fn main() {
    let backend = lilyco::detect_registry_backend();
    let reg = build_registry_with_policy(policy_for(backend));
    lilyco::run_registry_with("ldrive", reg, backend);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn registry_exposes_four_commands_with_proper_safety_tiers() {
        let reg = build_registry_with_policy(Arc::new(Interactive));
        let mut names: Vec<String> = reg.visible().map(|c| c.name.clone()).collect();
        names.sort();
        assert_eq!(names, vec!["gestures", "judge", "scenarios", "serve"]);

        for c in reg.visible() {
            if c.name == "serve" {
                assert_eq!(c.schema.safety, SafetyTier::Confirm);
            } else {
                assert_eq!(c.schema.safety, SafetyTier::ReadOnly);
            }
        }
    }
}

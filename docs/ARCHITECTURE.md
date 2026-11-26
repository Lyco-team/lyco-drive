# lyco-drive 架构设计文档

## 1. 目标（Goal）
将枯燥的驾照科目一/三/四理论与实操规则，转化为可实时交互的 3D 驾驶舱与路口场景体验，并通过 `lilyco` 框架实现「人类在 Web 3D 驾驶 + AI 经 MCP 实时出题与纠错」。

## 2. 模块边界（`lyco_dev` 六大支柱）
- **`crates/lyco-drive-core`（`#![no_std]` + `alloc`）**：纯交规状态机、仪表/灯光/手势/红绿灯/斑马线判定与 100 分制扣分引擎，零 IO、零 `.unwrap()`，可复用到 WASM 与移动端。
- **`crates/lyco-drive-server`（`ldrive`）**：薄 `lilyco` CLI/MCP + Axum 强类型 JSON API 层，不拼任何 HTML/UI。
- **`config/`**：全部交规场景（`rules.toml`）、交警 8 手势（`gestures.toml`）与中英 i18n 文案（`i18n/*.toml`）外置 TOML。
- **`web/`**：React + TypeScript + Three.js 3D 交互前端（零 `any`、支持快捷键、中英切换与无障碍语义标签）。

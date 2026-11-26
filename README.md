# lyco-drive (`ldrive`)

面向驾照科目与道路交通安全法规学习的 **3D 交互式模拟游戏**（Web 3D + Rust/`lilyco` 规则与 AI 考官引擎）。

## 核心特性

1. **车内仪表与按钮部件**：车速表、转速表、P/R/N/D 挡位、近光/远光/示廓/双闪/左右转向/雾灯/喇叭/安全带/手刹全交互，支持鼠标点击与键盘快捷键。
2. **3D 交警建模与 8 种标准手势动画**：实时关节插值演示《道路交通安全法》8 种交警指挥手势（停止、直行、左转、左转待转、右转、变道、减速慢行、靠边停车）。
3. **3D 十字路口场景**：红绿灯状态机（含倒计时）、斑马线（人行道）与过街行人礼让判定。
4. **Rust `no_std` 交规判分核心 + `lilyco` MCP**：所有法规条文、扣分标准与中英文案外置 TOML；人类用 Web 3D 练习，AI Agent 经 `ldrive --mcp` 担任实时驾校教练与判分考官。

## 快速运行

```bash
# 1. 验证 no_std 核心与全量 Rust 测试
cargo check -p lyco-drive-core --no-default-features
cargo test --workspace

# 2. 启动 Rust API 后端（或直接 --mcp 接入 AI）
cargo run -p lyco-drive-server -- serve --port 4310
cargo run -p lyco-drive-server -- --schema

# 3. 启动 Web 3D 前端
cd web && npm install && npm run dev
```

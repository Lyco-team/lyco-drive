import type { DriverAction, Locale } from './types';

export interface UiStrings {
  appTitle: string;
  score: string;
  scenario: string;
  gesturePreview: string;
  signalLabel: string;
  crosswalkLabel: string;
  pedestrianActive: string;
  pedestrianClear: string;
  cockpitTitle: string;
  shortcutsHint: string;
  lowBeam: string;
  highBeam: string;
  leftTurn: string;
  rightTurn: string;
  hazard: string;
  fog: string;
  seatbelt: string;
  handbrake: string;
  evaluate: string;
  nextScenario: string;
  passed: string;
  failed: string;
  actions: Record<DriverAction, string>;
}

export const I18N: Record<Locale, UiStrings> = {
  'zh-CN': {
    appTitle: 'Lyco Drive · 3D 驾照交规互动模拟器',
    score: '当前成绩',
    scenario: '考试场景',
    gesturePreview: '交警 8 手势实景演练',
    signalLabel: '红绿灯',
    crosswalkLabel: '人行横道',
    pedestrianActive: '有行人正在通过',
    pedestrianClear: '无行人',
    cockpitTitle: '车内仪表与控制部件',
    shortcutsHint: '快捷键: L 近光 · H 远光 · Q 左转 · E 右转 · X 双闪 · B 安全带 · Space 提交判定',
    lowBeam: '近光灯 (L)',
    highBeam: '远光灯 (H)',
    leftTurn: '左转向 (Q)',
    rightTurn: '右转向 (E)',
    hazard: '双闪 (X)',
    fog: '雾灯 (F)',
    seatbelt: '安全带 (B)',
    handbrake: '手刹 (P)',
    evaluate: '提交操作判定',
    nextScenario: '下一题场景',
    passed: '判定通过 · 扣 0 分',
    failed: '违规扣分',
    actions: {
      proceed: '直行通过',
      stop: '停止线前停车',
      yield_stop: '停车礼让行人',
      turn_left: '左转通过',
      turn_right: '右转通过',
      pull_over: '靠边停车',
    },
  },
  'en-US': {
    appTitle: 'Lyco Drive · 3D Traffic Law Simulator',
    score: 'Score',
    scenario: 'Exam Scenario',
    gesturePreview: '8 Police Hand Gestures',
    signalLabel: 'Traffic Light',
    crosswalkLabel: 'Crosswalk',
    pedestrianActive: 'Pedestrian Crossing',
    pedestrianClear: 'Clear',
    cockpitTitle: 'Vehicle Cockpit & Instruments',
    shortcutsHint: 'Keys: L LowBeam · H HighBeam · Q Left · E Right · X Hazard · B Belt · Space Judge',
    lowBeam: 'Low Beam (L)',
    highBeam: 'High Beam (H)',
    leftTurn: 'Left Signal (Q)',
    rightTurn: 'Right Signal (E)',
    hazard: 'Hazard (X)',
    fog: 'Fog Light (F)',
    seatbelt: 'Seatbelt (B)',
    handbrake: 'Handbrake (P)',
    evaluate: 'Evaluate Action',
    nextScenario: 'Next Scenario',
    passed: 'Passed · 0 Deducted',
    failed: 'Violation Deducted',
    actions: {
      proceed: 'Proceed Straight',
      stop: 'Stop at Line',
      yield_stop: 'Yield & Stop',
      turn_left: 'Turn Left',
      turn_right: 'Turn Right',
      pull_over: 'Pull Over',
    },
  },
};

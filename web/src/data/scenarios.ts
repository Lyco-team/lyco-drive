import type { CockpitState, DriverAction, GestureSpec, JudgeOutcome, ScenarioRule } from '../types';

export const FALLBACK_SCENARIOS: ScenarioRule[] = [
  {
    id: 'police-stop-over-green',
    title_zh: '绿灯但交警做出停止手势',
    title_en: 'Green Light Overridden by Police Stop Gesture',
    law_ref: '《道路交通安全法》第三十八条',
    deduct_points: 100,
    signal: 'green',
    gesture: 'stop',
    pedestrian_on_crosswalk: false,
    expected_action: 'stop',
    required_low_beam: false,
    forbid_high_beam: false,
    required_hazard: false,
    required_left_turn: false,
    required_right_turn: false,
    explanation_zh: '遇有交通警察现场指挥时，应当按照交通警察的指挥通行（交警手势优先于信号灯）。',
    explanation_en: 'Traffic police hand signals override traffic lights; stop before the stop line.',
  },
  {
    id: 'night-passing-meeting',
    title_zh: '夜间与对向来车会车（科目三灯光）',
    title_en: 'Nighttime Oncoming Vehicle Meeting (Headlights)',
    law_ref: '《道路交通安全法实施条例》第四十八条',
    deduct_points: 100,
    signal: 'green',
    gesture: 'none',
    pedestrian_on_crosswalk: false,
    expected_action: 'proceed',
    required_low_beam: true,
    forbid_high_beam: true,
    required_hazard: false,
    required_left_turn: false,
    required_right_turn: false,
    explanation_zh: '夜间会车距对向来车 150 米以外应改用近光灯，严禁开启远光灯。',
    explanation_en: 'Switch to low beam when meeting an oncoming vehicle; high beam is prohibited.',
  },
  {
    id: 'crosswalk-yield-pedestrian',
    title_zh: '绿灯直行遇人行横道行人正在通过',
    title_en: 'Yield to Pedestrian on Crosswalk',
    law_ref: '《道路交通安全法》第四十七条',
    deduct_points: 100,
    signal: 'green',
    gesture: 'none',
    pedestrian_on_crosswalk: true,
    expected_action: 'yield_stop',
    required_low_beam: false,
    forbid_high_beam: false,
    required_hazard: false,
    required_left_turn: false,
    required_right_turn: false,
    explanation_zh: '机动车行经人行横道时，应当减速行驶；遇行人正在通过人行横道，应当停车让行。',
    explanation_en: 'Slow down at crosswalks and stop to yield to crossing pedestrians.',
  },
  {
    id: 'police-left-turn',
    title_zh: '交警示意左转弯信号',
    title_en: 'Police Left Turn Signal',
    law_ref: '《道路交通安全法实施条例》第三十八条',
    deduct_points: 100,
    signal: 'red',
    gesture: 'left_turn',
    pedestrian_on_crosswalk: false,
    expected_action: 'turn_left',
    required_low_beam: false,
    forbid_high_beam: false,
    required_hazard: false,
    required_left_turn: true,
    required_right_turn: false,
    explanation_zh: '交警左转弯手势下，应开启左转向灯并在确保安全后左转通过路口。',
    explanation_en: 'Activate left turn signal and turn left safely per the officer gesture.',
  },
  {
    id: 'emergency-pull-over',
    title_zh: '交警示意靠边停车（故障/临检）',
    title_en: 'Police Pull Over Signal',
    law_ref: '《道路交通安全法实施条例》第六十条',
    deduct_points: 100,
    signal: 'green',
    gesture: 'pull_over',
    pedestrian_on_crosswalk: false,
    expected_action: 'pull_over',
    required_low_beam: false,
    forbid_high_beam: false,
    required_hazard: true,
    required_left_turn: false,
    required_right_turn: true,
    explanation_zh: '遇靠边停车手势，应开启右转向灯安全靠边停车，并开启双闪。',
    explanation_en: 'Signal right, pull over safely, and activate hazard lights.',
  },
];

export const FALLBACK_GESTURES: GestureSpec[] = [
  { id: 'stop', name_zh: '停止信号', name_en: 'Stop', meaning_zh: '左臂向前上方直伸，掌心向前，不准前方车辆通行。', meaning_en: 'Left arm raised straight forward.' },
  { id: 'straight', name_zh: '直行信号', name_en: 'Straight', meaning_zh: '左臂平伸，右臂向右平伸后向左摆动。', meaning_en: 'Arms extended horizontally, right arm sweeps across.' },
  { id: 'left_turn', name_zh: '左转弯信号', name_en: 'Left Turn', meaning_zh: '右臂向前平伸，左臂向右前方摆动。', meaning_en: 'Right arm forward, left arm sweeps right-forward.' },
  { id: 'left_wait', name_zh: '左转待转', name_en: 'Left Wait', meaning_zh: '左臂向左下方平伸并上下摆动。', meaning_en: 'Left arm angled downward swinging up and down.' },
  { id: 'right_turn', name_zh: '右转弯信号', name_en: 'Right Turn', meaning_zh: '左臂向前平伸，右臂向左前方摆动。', meaning_en: 'Left arm forward, right arm sweeps left-forward.' },
  { id: 'lane_change', name_zh: '变道信号', name_en: 'Lane Change', meaning_zh: '右臂向前平伸向左水平摆动。', meaning_en: 'Right arm forward sweeping horizontally left.' },
  { id: 'slow_down', name_zh: '减速慢行', name_en: 'Slow Down', meaning_zh: '右臂向右前方平伸掌心向下上下摆动。', meaning_en: 'Right arm forward-right waving vertically downward.' },
  { id: 'pull_over', name_zh: '靠边停车', name_en: 'Pull Over', meaning_zh: '左臂向前上方直伸，右臂向前下方摆动。', meaning_en: 'Left arm raised, right arm sweeping low to curb.' },
];

export function evaluateLocally(
  rule: ScenarioRule,
  action: DriverAction,
  cockpit: CockpitState,
): JudgeOutcome {
  const violations: string[] = [];
  if (!cockpit.telemetry.seatbelt_fastened) violations.push('未系安全带（扣 100 分）');
  if (action !== rule.expected_action) violations.push(`通行操作错误：预期 ${rule.expected_action}，实际 ${action}`);
  if (rule.required_low_beam && !cockpit.lights.low_beam) violations.push('未按规定开启近光灯');
  if (rule.forbid_high_beam && cockpit.lights.high_beam) violations.push('违规使用远光灯');
  if (rule.required_hazard && !cockpit.aux.hazard) violations.push('未按规定开启危险报警闪光灯（双闪）');
  if (rule.required_left_turn && !cockpit.lights.left_turn) violations.push('左转未提前开启左转向灯');
  if (rule.required_right_turn && !cockpit.lights.right_turn) violations.push('右转/靠边停车未开启右转向灯');
  const passed = violations.length === 0;
  return {
    passed,
    deducted: passed ? 0 : rule.deduct_points,
    violations,
    law_ref: rule.law_ref,
  };
}

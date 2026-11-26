export type Gear = 'P' | 'R' | 'N' | 'D';

export type TrafficSignal = 'red' | 'yellow' | 'green';

export type PoliceGesture =
  | 'none'
  | 'stop'
  | 'straight'
  | 'left_turn'
  | 'left_wait'
  | 'right_turn'
  | 'lane_change'
  | 'slow_down'
  | 'pull_over';

export type DriverAction =
  | 'proceed'
  | 'stop'
  | 'yield_stop'
  | 'turn_left'
  | 'turn_right'
  | 'pull_over';

export interface LightState {
  low_beam: boolean;
  high_beam: boolean;
  left_turn: boolean;
  right_turn: boolean;
}

export interface AuxLights {
  hazard: boolean;
  fog: boolean;
  position: boolean;
  wipers: boolean;
}

export interface SafetyTelemetry {
  seatbelt_fastened: boolean;
  handbrake_engaged: boolean;
  gear: Gear;
  speed_kmh: number;
}

export interface CockpitState {
  lights: LightState;
  aux: AuxLights;
  telemetry: SafetyTelemetry;
}

export interface ScenarioRule {
  id: string;
  title_zh: string;
  title_en: string;
  law_ref: string;
  deduct_points: number;
  signal: TrafficSignal;
  gesture: PoliceGesture;
  pedestrian_on_crosswalk: boolean;
  expected_action: DriverAction;
  required_low_beam: boolean;
  forbid_high_beam: boolean;
  required_hazard: boolean;
  required_left_turn: boolean;
  required_right_turn: boolean;
  explanation_zh: string;
  explanation_en: string;
}

export interface GestureSpec {
  id: PoliceGesture;
  name_zh: string;
  name_en: string;
  meaning_zh: string;
  meaning_en: string;
}

export interface JudgeOutcome {
  passed: boolean;
  deducted: number;
  violations: string[];
  law_ref: string;
}

export type Locale = 'zh-CN' | 'en-US';

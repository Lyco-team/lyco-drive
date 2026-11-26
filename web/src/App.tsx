import { useCallback, useEffect, useState } from 'react';
import { CockpitPanel } from './components/CockpitPanel';
import {
  RoadScene3D,
  type CameraMode,
  type LiveViolationEvent,
  type TelemetryTick,
} from './components/RoadScene3D';
import { evaluateLocally, FALLBACK_GESTURES, FALLBACK_SCENARIOS } from './data/scenarios';
import { I18N } from './i18n';
import type {
  CockpitState,
  DriverAction,
  GestureSpec,
  JudgeOutcome,
  Locale,
  PoliceGesture,
  ScenarioRule,
} from './types';

const INITIAL_COCKPIT: CockpitState = {
  lights: { low_beam: false, high_beam: false, left_turn: false, right_turn: false },
  aux: { hazard: false, fog: false, position: false, wipers: false },
  telemetry: { seatbelt_fastened: true, handbrake_engaged: false, gear: 'N', speed_kmh: 0 },
};

const ACTIONS: DriverAction[] = [
  'proceed',
  'stop',
  'yield_stop',
  'turn_left',
  'turn_right',
  'pull_over',
];

const CAMERA_MODES: CameraMode[] = ['chase', 'cockpit', 'top'];

export function App() {
  const [locale, setLocale] = useState<Locale>('zh-CN');
  const [mode, setMode] = useState<'freeroam' | 'exam'>('freeroam');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [resetToken, setResetToken] = useState(0);

  const [licensePoints, setLicensePoints] = useState(12);
  const [violationsLog, setViolationsLog] = useState<LiveViolationEvent[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryTick>({
    speedKmh: 0,
    rpm: 850,
    gear: 'N',
    signal: 'green',
    activeGesture: 'straight',
    headingDeg: 0,
  });

  const [scenarios, setScenarios] = useState<ScenarioRule[]>(FALLBACK_SCENARIOS);
  const [gestures, setGestures] = useState<GestureSpec[]>(FALLBACK_GESTURES);
  const [index, setIndex] = useState(0);
  const [cockpit, setCockpit] = useState<CockpitState>(INITIAL_COCKPIT);
  const [selectedAction, setSelectedAction] = useState<DriverAction>('stop');
  const [forcedGesture, setForcedGesture] = useState<PoliceGesture | null>(null);
  const [outcome, setOutcome] = useState<JudgeOutcome | null>(null);

  const strings = I18N[locale];
  const current = scenarios[index] ?? FALLBACK_SCENARIOS[0];

  useEffect(() => {
    fetch('/api/scenarios')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { scenarios?: ScenarioRule[] } | null) => {
        if (data?.scenarios && data.scenarios.length > 0) setScenarios(data.scenarios);
      })
      .catch(() => {});

    fetch('/api/gestures')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { gestures?: GestureSpec[] } | null) => {
        if (data?.gestures && data.gestures.length > 0) setGestures(data.gestures);
      })
      .catch(() => {});
  }, []);

  const handleTelemetry = useCallback((tick: TelemetryTick) => {
    setTelemetry(tick);
    setCockpit((prev) => ({
      ...prev,
      telemetry: {
        ...prev.telemetry,
        speed_kmh: tick.speedKmh,
        gear: tick.gear,
      },
    }));
  }, []);

  const handleViolation = useCallback((ev: LiveViolationEvent) => {
    setLicensePoints((pts) => Math.max(0, pts - ev.points));
    setViolationsLog((prev) => [ev, ...prev].slice(0, 6));
  }, []);

  const submitJudgment = useCallback(async () => {
    try {
      const res = await fetch('/api/judge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          scenario_id: current.id,
          action: selectedAction,
          cockpit,
        }),
      });
      if (res.ok) {
        const judged = (await res.json()) as JudgeOutcome;
        setOutcome(judged);
        return;
      }
    } catch {
      // Fallback to local evaluator
    }
    setOutcome(evaluateLocally(current, selectedAction, cockpit));
  }, [cockpit, current, selectedAction]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'c') {
        setCameraMode((m) => CAMERA_MODES[(CAMERA_MODES.indexOf(m) + 1) % CAMERA_MODES.length]);
      }
      if (key === 'r') setResetToken((n) => n + 1);
      if (key === 'l') setCockpit((c) => ({ ...c, lights: { ...c.lights, low_beam: !c.lights.low_beam } }));
      if (key === 'h') setCockpit((c) => ({ ...c, lights: { ...c.lights, high_beam: !c.lights.high_beam } }));
      if (key === 'q') setCockpit((c) => ({ ...c, lights: { ...c.lights, left_turn: !c.lights.left_turn } }));
      if (key === 'e') setCockpit((c) => ({ ...c, lights: { ...c.lights, right_turn: !c.lights.right_turn } }));
      if (key === 'x') setCockpit((c) => ({ ...c, aux: { ...c.aux, hazard: !c.aux.hazard } }));
      if (key === 'f') setCockpit((c) => ({ ...c, aux: { ...c.aux, fog: !c.aux.fog } }));
      if (key === 'b') {
        setCockpit((c) => ({
          ...c,
          telemetry: { ...c.telemetry, seatbelt_fastened: !c.telemetry.seatbelt_fastened },
        }));
      }
      if (key === 'p') {
        setCockpit((c) => ({
          ...c,
          telemetry: { ...c.telemetry, handbrake_engaged: !c.telemetry.handbrake_engaged },
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const cameraLabel =
    cameraMode === 'chase'
      ? locale === 'zh-CN'
        ? 'GTA 追尾视角 (C)'
        : 'Chase Cam (C)'
      : cameraMode === 'cockpit'
        ? locale === 'zh-CN'
          ? '第一人称驾驶舱 (C)'
          : 'Cockpit Cam (C)'
        : locale === 'zh-CN'
          ? '俯视科二视角 (C)'
          : 'Top-Down Cam (C)';

  return (
    <div className="layout">
      <header className="topbar">
        <h1>{strings.appTitle}</h1>
        <div className="topbar-right">
          <button
            type="button"
            className={mode === 'freeroam' ? 'mode-btn active' : 'mode-btn'}
            onClick={() => setMode('freeroam')}
          >
            {locale === 'zh-CN' ? 'GTA 自由驾驶' : 'Free Roam'}
          </button>
          <button
            type="button"
            className={mode === 'exam' ? 'mode-btn active' : 'mode-btn'}
            onClick={() => setMode('exam')}
          >
            {locale === 'zh-CN' ? '科目考题判分' : 'Exam Mode'}
          </button>
          <button
            type="button"
            className="lang-btn"
            onClick={() =>
              setCameraMode((m) => CAMERA_MODES[(CAMERA_MODES.indexOf(m) + 1) % CAMERA_MODES.length])
            }
          >
            {cameraLabel}
          </button>
          <button
            type="button"
            className="lang-btn"
            onClick={() => {
              setResetToken((n) => n + 1);
              setLicensePoints(12);
              setViolationsLog([]);
            }}
          >
            {locale === 'zh-CN' ? '复位 (R)' : 'Reset (R)'}
          </button>
          <button
            type="button"
            className="lang-btn"
            onClick={() => setLocale((l) => (l === 'zh-CN' ? 'en-US' : 'zh-CN'))}
          >
            {locale === 'zh-CN' ? 'EN' : '中文'}
          </button>
        </div>
      </header>

      <main className="main-grid">
        <div className="stage-col">
          <div className="viewport-wrap">
            <RoadScene3D
              cameraMode={cameraMode}
              forcedGesture={forcedGesture}
              cockpit={cockpit}
              resetToken={resetToken}
              onTelemetry={handleTelemetry}
              onViolation={handleViolation}
            />
            <div className="hud-top-left">
              <span className={licensePoints <= 6 ? 'hud-pill danger' : 'hud-pill'}>
                {locale === 'zh-CN' ? '驾照剩余分' : 'License Pts'}: <strong>{licensePoints} / 12</strong>
              </span>
              <span className={`hud-pill sig-${telemetry.signal}`}>
                {strings.signalLabel}: {telemetry.signal.toUpperCase()}
              </span>
              <span className="hud-pill">
                {locale === 'zh-CN' ? '交警手势' : 'Officer'}: {telemetry.activeGesture}
              </span>
            </div>
            <div className="hud-bottom-left">
              <div className="speedo">
                <span className="speed-num">{telemetry.speedKmh}</span>
                <span className="speed-unit">km/h</span>
              </div>
              <div className="rpm-gear">
                <span>{telemetry.gear}</span>
                <span>{telemetry.rpm} RPM</span>
              </div>
              <span className="drive-keys">WASD / ↑↓←→ 驾驶 · Space 手刹 · C 切视角</span>
            </div>
          </div>

          <CockpitPanel cockpit={cockpit} strings={strings} onChange={setCockpit} />
        </div>

        <aside className="side-col">
          {mode === 'freeroam' ? (
            <section className="card">
              <h2>{locale === 'zh-CN' ? '电子交警实时抓拍记录' : 'Live Traffic Law Enforcement'}</h2>
              {violationsLog.length === 0 ? (
                <p className="muted">
                  {locale === 'zh-CN'
                    ? '用 WASD 在 3D 城市中自由驾驶！闯红灯、无视交警停止手势、斑马线不礼让行人、超速(>60)或未系安全带将被实时抓拍扣分。'
                    : 'Drive freely with WASD! Running red lights, ignoring officer STOP gestures, failing to yield at crosswalks, or speeding (>60 km/h) triggers live deductions.'}
                </p>
              ) : (
                <ul className="violation-list" aria-live="assertive">
                  {violationsLog.map((v, i) => (
                    <li key={`${v.code}-${i}`} className="violation-item">
                      <strong>
                        -{v.points} 分 · {locale === 'zh-CN' ? v.titleZh : v.titleEn}
                      </strong>
                      <span>{v.lawRef}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : (
            <section className="card">
              <div className="card-meta">
                <span>
                  {strings.scenario} #{index + 1}/{scenarios.length}
                </span>
                <span>{current.law_ref}</span>
              </div>
              <h2>{locale === 'zh-CN' ? current.title_zh : current.title_en}</h2>
              <div className="action-grid" role="radiogroup" aria-label="Driving maneuver">
                {ACTIONS.map((act) => (
                  <button
                    key={act}
                    type="button"
                    role="radio"
                    aria-checked={selectedAction === act}
                    className={selectedAction === act ? 'act-btn selected' : 'act-btn'}
                    onClick={() => setSelectedAction(act)}
                  >
                    {strings.actions[act]}
                  </button>
                ))}
              </div>
              <div className="cta-row">
                <button type="button" className="primary-btn" onClick={() => void submitJudgment()}>
                  {strings.evaluate}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    setIndex((i) => (i + 1) % scenarios.length);
                    setOutcome(null);
                  }}
                >
                  {strings.nextScenario}
                </button>
              </div>
              {outcome && (
                <div
                  className={outcome.passed ? 'result-box pass' : 'result-box fail'}
                  role="status"
                  aria-live="assertive"
                >
                  <strong>
                    {outcome.passed ? strings.passed : `${strings.failed} (-${outcome.deducted})`}
                  </strong>
                  <p>{locale === 'zh-CN' ? current.explanation_zh : current.explanation_en}</p>
                  {outcome.violations.length > 0 && (
                    <ul>
                      {outcome.violations.map((v) => (
                        <li key={v}>{v}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          )}

          <section className="card">
            <h3>{strings.gesturePreview}</h3>
            <div className="gesture-grid">
              {gestures.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={forcedGesture === g.id ? 'g-btn active' : 'g-btn'}
                  onClick={() => setForcedGesture(g.id === forcedGesture ? null : g.id)}
                >
                  {locale === 'zh-CN' ? g.name_zh : g.name_en}
                </button>
              ))}
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}

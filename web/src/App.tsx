import { useCallback, useEffect, useState } from 'react';
import { CockpitPanel } from './components/CockpitPanel';
import { RoadScene3D } from './components/RoadScene3D';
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
  telemetry: { seatbelt_fastened: true, handbrake_engaged: false, gear: 'D', speed_kmh: 30 },
};

const ACTIONS: DriverAction[] = [
  'proceed',
  'stop',
  'yield_stop',
  'turn_left',
  'turn_right',
  'pull_over',
];

export function App() {
  const [locale, setLocale] = useState<Locale>('zh-CN');
  const [scenarios, setScenarios] = useState<ScenarioRule[]>(FALLBACK_SCENARIOS);
  const [gestures, setGestures] = useState<GestureSpec[]>(FALLBACK_GESTURES);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(100);
  const [cockpit, setCockpit] = useState<CockpitState>(INITIAL_COCKPIT);
  const [selectedAction, setSelectedAction] = useState<DriverAction>('stop');
  const [previewGesture, setPreviewGesture] = useState<PoliceGesture | null>(null);
  const [outcome, setOutcome] = useState<JudgeOutcome | null>(null);

  const strings = I18N[locale];
  const current = scenarios[index] ?? FALLBACK_SCENARIOS[0];
  const activeGesture = previewGesture ?? current.gesture;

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
        if (!judged.passed) setScore((s) => Math.max(0, s - judged.deducted));
        return;
      }
    } catch {
      // Fallback to pure local evaluator when running static frontend standalone
    }
    const local = evaluateLocally(current, selectedAction, cockpit);
    setOutcome(local);
    if (!local.passed) setScore((s) => Math.max(0, s - local.deducted));
  }, [cockpit, current, selectedAction]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'l') setCockpit((c) => ({ ...c, lights: { ...c.lights, low_beam: !c.lights.low_beam } }));
      if (key === 'h') setCockpit((c) => ({ ...c, lights: { ...c.lights, high_beam: !c.lights.high_beam } }));
      if (key === 'q') setCockpit((c) => ({ ...c, lights: { ...c.lights, left_turn: !c.lights.left_turn } }));
      if (key === 'e') setCockpit((c) => ({ ...c, lights: { ...c.lights, right_turn: !c.lights.right_turn } }));
      if (key === 'x') setCockpit((c) => ({ ...c, aux: { ...c.aux, hazard: !c.aux.hazard } }));
      if (key === 'f') setCockpit((c) => ({ ...c, aux: { ...c.aux, fog: !c.aux.fog } }));
      if (key === 'b') setCockpit((c) => ({ ...c, telemetry: { ...c.telemetry, seatbelt_fastened: !c.telemetry.seatbelt_fastened } }));
      if (key === 'p') setCockpit((c) => ({ ...c, telemetry: { ...c.telemetry, handbrake_engaged: !c.telemetry.handbrake_engaged } }));
      if (e.code === 'Space') {
        e.preventDefault();
        void submitJudgment();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitJudgment]);

  const handleNext = () => {
    setIndex((i) => (i + 1) % scenarios.length);
    setPreviewGesture(null);
    setOutcome(null);
  };

  return (
    <div className="layout">
      <header className="topbar">
        <h1>{strings.appTitle}</h1>
        <div className="topbar-right">
          <span className="score-badge" aria-live="polite">
            {strings.score}: <strong>{score}</strong>
          </span>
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
          <RoadScene3D
            signal={current.signal}
            gesture={activeGesture}
            pedestrianOnCrosswalk={current.pedestrian_on_crosswalk}
            cockpit={cockpit}
          />
          <CockpitPanel cockpit={cockpit} strings={strings} onChange={setCockpit} />
        </div>

        <aside className="side-col">
          <section className="card">
            <div className="card-meta">
              <span>{strings.scenario} #{index + 1}/{scenarios.length}</span>
              <span>{strings.signalLabel}: {current.signal.toUpperCase()}</span>
              <span>
                {strings.crosswalkLabel}:{' '}
                {current.pedestrian_on_crosswalk ? strings.pedestrianActive : strings.pedestrianClear}
              </span>
            </div>
            <h2>{locale === 'zh-CN' ? current.title_zh : current.title_en}</h2>
            <p className="law-ref">{current.law_ref}</p>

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
              <button type="button" className="secondary-btn" onClick={handleNext}>
                {strings.nextScenario}
              </button>
            </div>

            {outcome && (
              <div
                className={outcome.passed ? 'result-box pass' : 'result-box fail'}
                role="status"
                aria-live="assertive"
              >
                <strong>{outcome.passed ? strings.passed : `${strings.failed} (-${outcome.deducted})`}</strong>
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

          <section className="card">
            <h3>{strings.gesturePreview}</h3>
            <div className="gesture-grid">
              {gestures.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={activeGesture === g.id ? 'g-btn active' : 'g-btn'}
                  onClick={() => setPreviewGesture(g.id === previewGesture ? null : g.id)}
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

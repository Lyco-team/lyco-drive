import type { CockpitState, Gear } from '../types';
import type { UiStrings } from '../i18n';

interface CockpitPanelProps {
  cockpit: CockpitState;
  strings: UiStrings;
  onChange: (next: CockpitState) => void;
}

const GEARS: Gear[] = ['P', 'R', 'N', 'D'];

export function CockpitPanel({ cockpit, strings, onChange }: CockpitPanelProps) {
  const toggleLight = (key: keyof CockpitState['lights']) => {
    onChange({
      ...cockpit,
      lights: { ...cockpit.lights, [key]: !cockpit.lights[key] },
    });
  };

  const toggleAux = (key: keyof CockpitState['aux']) => {
    onChange({
      ...cockpit,
      aux: { ...cockpit.aux, [key]: !cockpit.aux[key] },
    });
  };

  const toggleTelemetry = (key: 'seatbelt_fastened' | 'handbrake_engaged') => {
    onChange({
      ...cockpit,
      telemetry: { ...cockpit.telemetry, [key]: !cockpit.telemetry[key] },
    });
  };

  const setGear = (gear: Gear) => {
    onChange({
      ...cockpit,
      telemetry: {
        ...cockpit.telemetry,
        gear,
        speed_kmh: gear === 'P' || gear === 'N' ? 0 : cockpit.telemetry.speed_kmh || 30,
      },
    });
  };

  return (
    <section className="cockpit-panel" aria-label={strings.cockpitTitle}>
      <div className="cockpit-header">
        <h2>{strings.cockpitTitle}</h2>
        <div className="gauges" aria-label="Vehicle gauges">
          <div className="gauge-chip">
            <span className="gauge-value">{cockpit.telemetry.speed_kmh}</span>
            <span className="gauge-unit">km/h</span>
          </div>
          <div className="gauge-chip">
            <span className="gauge-value">{cockpit.telemetry.gear}</span>
            <span className="gauge-unit">GEAR</span>
          </div>
        </div>
      </div>

      <div className="switch-grid">
        <button
          type="button"
          className={cockpit.lights.low_beam ? 'sw active-green' : 'sw'}
          aria-pressed={cockpit.lights.low_beam}
          onClick={() => toggleLight('low_beam')}
        >
          {strings.lowBeam}
        </button>
        <button
          type="button"
          className={cockpit.lights.high_beam ? 'sw active-blue' : 'sw'}
          aria-pressed={cockpit.lights.high_beam}
          onClick={() => toggleLight('high_beam')}
        >
          {strings.highBeam}
        </button>
        <button
          type="button"
          className={cockpit.lights.left_turn ? 'sw active-amber' : 'sw'}
          aria-pressed={cockpit.lights.left_turn}
          onClick={() => toggleLight('left_turn')}
        >
          {strings.leftTurn}
        </button>
        <button
          type="button"
          className={cockpit.lights.right_turn ? 'sw active-amber' : 'sw'}
          aria-pressed={cockpit.lights.right_turn}
          onClick={() => toggleLight('right_turn')}
        >
          {strings.rightTurn}
        </button>
        <button
          type="button"
          className={cockpit.aux.hazard ? 'sw active-red' : 'sw'}
          aria-pressed={cockpit.aux.hazard}
          onClick={() => toggleAux('hazard')}
        >
          {strings.hazard}
        </button>
        <button
          type="button"
          className={cockpit.aux.fog ? 'sw active-amber' : 'sw'}
          aria-pressed={cockpit.aux.fog}
          onClick={() => toggleAux('fog')}
        >
          {strings.fog}
        </button>
        <button
          type="button"
          className={cockpit.telemetry.seatbelt_fastened ? 'sw active-green' : 'sw active-red'}
          aria-pressed={cockpit.telemetry.seatbelt_fastened}
          onClick={() => toggleTelemetry('seatbelt_fastened')}
        >
          {strings.seatbelt}
        </button>
        <button
          type="button"
          className={cockpit.telemetry.handbrake_engaged ? 'sw active-red' : 'sw'}
          aria-pressed={cockpit.telemetry.handbrake_engaged}
          onClick={() => toggleTelemetry('handbrake_engaged')}
        >
          {strings.handbrake}
        </button>
      </div>

      <div className="gear-row" role="group" aria-label="Gear selector">
        {GEARS.map((g) => (
          <button
            key={g}
            type="button"
            className={cockpit.telemetry.gear === g ? 'gear-btn active' : 'gear-btn'}
            aria-pressed={cockpit.telemetry.gear === g}
            onClick={() => setGear(g)}
          >
            {g}
          </button>
        ))}
      </div>
      <p className="shortcuts-hint">{strings.shortcutsHint}</p>
    </section>
  );
}

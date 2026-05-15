import type { MarqueeSpec, Size, DotVariant, Trigger, BackgroundKind } from '../types';
import { Segmented } from './controls/Segmented';
import { Slider } from './controls/Slider';
import { AccentPicker } from './controls/AccentPicker';
import { HexInput } from './controls/HexInput';
import { normalizeText } from '../flap-core/charset';

interface Props {
  spec: MarqueeSpec;
  set: (patch: Partial<MarqueeSpec>) => void;
  setTiming: (patch: Partial<MarqueeSpec['timing']>) => void;
}

const SIZE_OPTS: { value: Size; label: string }[] = [
  { value: 'sm', label: 'SM' },
  { value: 'md', label: 'MD' },
  { value: 'lg', label: 'LG' },
  { value: 'xl', label: 'XL' },
];
const DOT_OPTS: { value: DotVariant; label: string }[] = [
  { value: 'plain', label: 'PLAIN' },
  { value: 'chev',  label: 'CHEV' },
  { value: 'gold',  label: 'GOLD' },
  { value: 'none',  label: 'NONE' },
];
const TRIGGER_OPTS: { value: Trigger; label: string }[] = [
  { value: 'onLoad', label: 'ON LOAD' },
  { value: 'onHover', label: 'ON HOVER' },
  { value: 'manual', label: 'MANUAL' },
];
const BG_OPTS: { value: BackgroundKind; label: string }[] = [
  { value: 'canvas', label: 'PAPER' },
  { value: 'card',   label: 'CARD' },
  { value: 'dark',   label: 'DARK' },
  { value: 'custom', label: 'CUSTOM' },
];

export function ControlPanel({ spec, set, setTiming }: Props) {
  const { rejected } = normalizeText(spec.text);

  return (
    <aside className="builder-stack">
      {/* 01 · MESSAGE */}
      <div className="stage stage-section">
        <span className="stage-num">01 · MESSAGE</span>
        <h3>Text</h3>
        <div className="field">
          <div className="field-row">
            <label className="lab-label" htmlFor="msg">String</label>
            <span className="lab-meta">{spec.text.length} chars</span>
          </div>
          <input
            id="msg"
            className="lab-input"
            type="text"
            value={spec.text}
            maxLength={24}
            onChange={(e) => set({ text: e.target.value, length: Math.max(e.target.value.length, spec.length) })}
          />
        </div>
        {rejected.length > 0 && (
          <span className="lab-chip bad">
            <span className="dot" />
            Unsupported: {[...new Set(rejected)].join(' ')}
          </span>
        )}
        <Slider
          label="Length (tiles)"
          unit=""
          min={1}
          max={24}
          step={1}
          value={spec.length}
          onChange={(v) => set({ length: v })}
        />
      </div>

      {/* 02 · TILE */}
      <div className="stage stage-section">
        <span className="stage-num">02 · TILE</span>
        <h3>Look</h3>
        <div className="field">
          <label className="lab-label">Size</label>
          <Segmented value={spec.size} options={SIZE_OPTS} onChange={(v) => set({ size: v })} />
        </div>
        <div className="field">
          <label className="lab-label">Dot</label>
          <Segmented value={spec.dot} options={DOT_OPTS} onChange={(v) => set({ dot: v })} />
        </div>
        <AccentPicker value={spec.accent} onChange={(a) => set({ accent: a })} />
      </div>

      {/* 03 · MOTION */}
      <div className="stage stage-section">
        <span className="stage-num">03 · MOTION</span>
        <h3>Timing</h3>
        <Slider label="Animation length" unit="" min={0} max={8} step={1} value={spec.timing.spinCycles} onChange={(v) => setTiming({ spinCycles: v })} />
        <Slider label="Rapid cycle"  unit="ms" min={10}  max={120} step={5}  value={spec.timing.rapidMs}   onChange={(v) => setTiming({ rapidMs: v })} />
        <Slider label="Landing flip" unit="ms" min={120} max={900} step={20} value={spec.timing.landingMs} onChange={(v) => setTiming({ landingMs: v })} />
        <Slider label="Entry delay"  unit="ms" min={0}   max={1200} step={50} value={spec.timing.entryMs}   onChange={(v) => setTiming({ entryMs: v })} />
        <Slider label="Stagger"      unit="ms" min={0}   max={80}  step={5}  value={spec.timing.stagger}   onChange={(v) => setTiming({ stagger: v })} />
        <div className="ctrl">
          <button className="lab-btn ghost sm" onClick={() => setTiming({ rapidMs: 20, landingMs: 200, entryMs: 0,   spinCycles: 1 })}>Snappy</button>
          <button className="lab-btn ghost sm" onClick={() => setTiming({ rapidMs: 30, landingMs: 300, entryMs: 350, spinCycles: 3 })}>Default</button>
          <button className="lab-btn ghost sm" onClick={() => setTiming({ rapidMs: 60, landingMs: 600, entryMs: 600, spinCycles: 5 })}>Languid</button>
        </div>
        <div className="field">
          <label className="lab-label">Trigger</label>
          <Segmented value={spec.trigger} options={TRIGGER_OPTS} onChange={(v) => set({ trigger: v })} />
        </div>
      </div>

      {/* 04 · STAGE BACKGROUND (the panel's "Stage" section) */}
      <div className="stage stage-section">
        <span className="stage-num">04 · STAGE</span>
        <h3>Background</h3>
        <Segmented value={spec.background.kind} options={BG_OPTS} onChange={(v) => set({ background: { ...spec.background, kind: v } })} />
        {spec.background.kind === 'custom' && (
          <div className="field-row">
            <label className="lab-label">Hex</label>
            <HexInput
              value={spec.background.color ?? '#F4F2EC'}
              onCommit={(hex) => set({ background: { kind: 'custom', color: hex } })}
            />
          </div>
        )}
      </div>
    </aside>
  );
}

import { useState } from 'react';
import type { MarqueeSpec } from '../types';
import { Segmented } from './controls/Segmented';
import { createSink, resolveFormat, exportPng, TRANSPARENT_SENTINEL } from '../encoders';
import type { Format } from '../encoders';
import { recordAnimation } from '../flap-render-canvas/recordAnimation';
import { buildTimeline } from '../flap-core/timing';

interface Props { spec: MarqueeSpec }

const FORMAT_OPTS: { value: Format; label: string }[] = [
  { value: 'gif',  label: 'GIF' },
  { value: 'mp4',  label: 'MP4' },
  { value: 'webm', label: 'WEBM' },
  { value: 'png',  label: 'PNG' },
];
const FPS_OPTS = [
  { value: '24', label: '24' },
  { value: '30', label: '30' },
  { value: '60', label: '60' },
] as const;
const SCALE_OPTS = [
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
  { value: '3', label: '3×' },
] as const;
const LOOP_OPTS = [
  { value: 'once', label: 'ONCE' },
  { value: 'loop', label: 'LOOP' },
] as const;

function filename(spec: MarqueeSpec, ext: string): string {
  const text = spec.text.replace(/[^A-Z0-9]/gi, '').slice(0, 12) || 'flap';
  const accent = typeof spec.accent === 'string' ? spec.accent : 'custom';
  return `split-flap-${text}-${accent}.${ext}`;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportPanel({ spec }: Props) {
  const [format, setFormat] = useState<Format>('gif');
  const [fps, setFps]       = useState<'24'|'30'|'60'>('30');
  const [scale, setScale]   = useState<'1'|'2'|'3'>('2');
  const [loop, setLoop]     = useState<'once'|'loop'>('loop');
  const [transparent, setTransparent] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError]   = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const totalFrames = (() => {
    const ms = buildTimeline(spec).totalMs;
    return Math.ceil((ms / 1000) * Number(fps));
  })();

  const onRender = async () => {
    setError(null);
    const { effective, warning: w } = resolveFormat(format);
    setWarning(w);
    setProgress(0);
    try {
      let blob: Blob;
      let ext = effective;

      if (effective === 'png') {
        blob = await exportPng(spec, Number(scale));
        ext = 'png';
      } else {
        // Transparent only applies to GIF (other encoders are full-color
        // video formats). Pair the sink's sentinel color with the same
        // sentinel forwarded to renderFrame as the background fill.
        const useTransparent = effective === 'gif' && transparent;
        const sink = createSink(effective, {
          format: effective,
          fps: Number(fps),
          scale: Number(scale),
          loop: loop === 'loop',
          transparent: useTransparent,
        })!;
        sink.onProgress = setProgress;
        blob = await recordAnimation(spec, sink, {
          fps: Number(fps),
          scale: Number(scale),
          bgOverride: useTransparent ? TRANSPARENT_SENTINEL : undefined,
          crop: useTransparent,
          // GIF "loop once": append a 30-second settled hold frame so clients
          // that ignore the Netscape loop-count block pause before looping.
          holdMs: effective === 'gif' && loop === 'once' ? 30_000 : undefined,
        });
      }
      download(blob, filename(spec, ext));
      setProgress(1);
    } catch (e) {
      setError((e as Error).message);
      setProgress(null);
    }
  };

  return (
    <aside className="builder-stack">
      <div className="stage stage-section">
        <span className="stage-num">05 · EXPORT</span>
        <h3>Render</h3>

        <div className="field">
          <label className="lab-label">Format</label>
          <Segmented value={format} options={FORMAT_OPTS} onChange={setFormat} />
        </div>

        {format !== 'png' && (
          <div className="field">
            <label className="lab-label">FPS</label>
            <Segmented value={fps} options={FPS_OPTS} onChange={setFps} />
          </div>
        )}

        <div className="field">
          <label className="lab-label">Scale</label>
          <Segmented value={scale} options={SCALE_OPTS} onChange={setScale} />
        </div>

        {format === 'gif' && (
          <div className="field">
            <label className="lab-label">Loop</label>
            <Segmented value={loop} options={LOOP_OPTS} onChange={setLoop} />
          </div>
        )}

        {format === 'gif' && (
          <div className="field">
            <div className="field-row">
              <label className="lab-label" htmlFor="transparent-bg">Background</label>
              <button
                id="transparent-bg"
                type="button"
                role="switch"
                aria-checked={transparent}
                className={'lab-toggle' + (transparent ? ' on' : '')}
                onClick={() => setTransparent((v) => !v)}
              />
            </div>
            <span className="lab-meta">
              {transparent ? 'Transparent — stage background is dropped' : 'Solid — uses the stage background'}
            </span>
          </div>
        )}

        {warning && <span className="lab-chip warn"><span className="dot" />{warning}</span>}
        {error && <span className="lab-chip bad"><span className="dot" />{error}</span>}

        <div className="ctrl">
          <button className="lab-btn primary" disabled={progress !== null && progress < 1} onClick={onRender}>
            {progress === null ? 'Render →' : progress < 1 ? 'Rendering…' : 'Done · Render again'}
          </button>
        </div>

        {progress !== null && format !== 'png' && (
          <div className="lab-progress">
            <div className="track"><div className="fill" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <span className="val">{Math.round(progress * totalFrames)} / {totalFrames}</span>
          </div>
        )}

        <div className="ctrl">
          <button
            className="lab-btn quiet"
            onClick={() => { navigator.clipboard?.writeText(window.location.href); }}
          >
            Copy share URL
          </button>
          <span className="lab-mono lab-meta" style={{ alignSelf: 'center' }}>
            {window.location.pathname}?s=…
          </span>
        </div>
      </div>
    </aside>
  );
}

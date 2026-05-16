import { useRef } from 'react';
import type { MarqueeSpec } from '../types';
import { FlapMarquee } from '../flap-render-dom/FlapMarquee';

interface Props { spec: MarqueeSpec }

function backgroundStyle(spec: MarqueeSpec): React.CSSProperties {
  switch (spec.background.kind) {
    case 'canvas': return { background: 'var(--lab-canvas)' };
    case 'card':   return { background: 'var(--lab-card)' };
    case 'dark':   return { background: '#0A0A0A' };
    case 'custom': return { background: spec.background.color ?? '#F4F2EC' };
  }
}

export function Stage({ spec }: Props) {
  const replayRef = useRef<() => void>(() => {});

  return (
    <main className={'stage' + (spec.background.kind === 'dark' ? ' dark' : '')} style={{ ...backgroundStyle(spec), minHeight: 320, alignItems: 'center', justifyContent: 'center', gap: 28 }}>
      <FlapMarquee spec={spec} onReplayRef={(fn) => { replayRef.current = fn; }} />
      <button className="lab-btn accent" onClick={() => replayRef.current()}>▶ Replay</button>
    </main>
  );
}

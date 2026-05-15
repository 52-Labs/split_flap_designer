import { useEffect, useRef } from 'react';
import type { MarqueeSpec, TileVisual } from '../types';
import { accentColor } from '../flap-core/charset';
import { useFlapAnimation } from './useFlapAnimation';

interface Props {
  spec: MarqueeSpec;
  /** Forwarded so a parent can request a replay. */
  onReplayRef?: (replay: () => void) => void;
}

const SIZE_PX: Record<MarqueeSpec['size'], number> = {
  sm: 22, md: 30, lg: 42, xl: 60,
};

/**
 * A single tile.
 *
 * Idle/settled: rendered as ONE element (`.lab-flap-static`) holding the
 *   full glyph. The 52 Labs Tile font bakes its own hinge line into each
 *   glyph, so a single un-clipped character already gives us the seam we
 *   want — no top/bottom assembly required. This is what kills the
 *   "double-hinge" artifact: there is no clip boundary to disagree with
 *   the font's hinge.
 *
 * Flipping (rapid/landing): rendered as the four-half 3D rig the flip
 *   animation needs (back/front × top/bottom).
 *     back-top    ← TO     (revealed when front-top falls away)
 *     back-bottom ← FROM   (covered when front-bottom rises in)
 *     front-top   ← FROM
 *     front-bottom ← TO
 */
function Flap({ visual, rapidMs, landingMs }: { visual: TileVisual; rapidMs: number; landingMs: number }) {
  const flipping = visual.state === 'rapid' || visual.state === 'landing';
  const from = flipping ? visual.from : visual.char;
  const to   = flipping ? visual.to   : visual.char;

  const ref = useRef<HTMLSpanElement>(null);
  // Restart the CSS animation by toggling .is-flipping on each new (from, to) pair.
  useEffect(() => {
    if (!ref.current) return;
    if (flipping) {
      ref.current.classList.remove('is-flipping');
      // Force reflow so the animation restarts.
      void ref.current.offsetWidth;
      ref.current.classList.add('is-flipping');
    } else {
      ref.current.classList.remove('is-flipping');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, flipping]);

  // The CSS animation is one half-flip of duration --lab-flap-half-dur,
  // followed by the second half via animation-delay. So one full visual flip
  // takes 2 × half-dur. Match it to spec timing for the active phase.
  const halfMs = visual.state === 'landing'
    ? Math.round(landingMs / 2)
    : Math.round(rapidMs / 2);

  return (
    <span
      className="lab-flap"
      ref={ref}
      style={{ ['--lab-flap-half-dur' as never]: `${halfMs}ms` }}
    >
      {flipping ? (
        <>
          <span className="lab-flap-half lab-flap-back-top"><span>{to}</span></span>
          <span className="lab-flap-half lab-flap-back-bottom"><span>{from}</span></span>
          <span className="lab-flap-half lab-flap-front-top"><span>{from}</span></span>
          <span className="lab-flap-half lab-flap-front-bottom"><span>{to}</span></span>
          <span className="lab-flap-hinge" />
        </>
      ) : (
        <span className="lab-flap-static">{from}</span>
      )}
    </span>
  );
}

export function FlapMarquee({ spec, onReplayRef }: Props) {
  const { visuals, dotVisual, replay } = useFlapAnimation(spec);

  // Expose replay() to the parent.
  useEffect(() => { onReplayRef?.(replay); }, [onReplayRef, replay]);

  const tileSize = SIZE_PX[spec.size];

  // Set per-instance CSS vars driving labs.css / flap.css.
  const style: React.CSSProperties = {
    ['--mq-tile' as never]: `${tileSize}px`,
    ['--mq-pad' as never]: `${tileSize <= 22 ? 2 : tileSize <= 30 ? 3 : tileSize <= 42 ? 4 : 5}px`,
    ['--app-accent' as never]: accentColor(spec.accent),
  };

  // Class list mirrors the reference HTML's lab-mq + size class.
  const sizeClass = spec.size === 'md' ? '' : ` ${spec.size}`;

  // The dot mirrors the letter tiles: it's a full split-flap that spins
  // through color codepoints (E000…E007) before landing on the spec's
  // accent — same idea as Vestaboard's color flap. `dotVisual` from the
  // hook drives the same per-frame state machine the letter Flaps use.
  // For custom-hex accents there's no font glyph, so we fall back to the
  // labs.css CSS-bg dot (the :has(.lab-flap) overrides in flap.css won't
  // fire when no .lab-flap child is rendered).
  const dot = spec.dot !== 'none' ? (
    <span
      className={
        'lab-mq-dot' +
        (spec.dot === 'gold' ? ' gold' : '') +
        (spec.dot === 'chev' ? ' chev' : '')
      }
    >
      {dotVisual !== null && (
        <Flap
          visual={dotVisual}
          rapidMs={spec.timing.rapidMs}
          landingMs={spec.timing.landingMs}
        />
      )}
    </span>
  ) : null;

  return (
    <div
      className={'lab-mq is-animated' + sizeClass}
      style={style}
      data-app={typeof spec.accent === 'string' ? spec.accent : undefined}
    >
      {dot}
      <span className="lab-mq-text">
        {visuals.map((v, i) => (
          <Flap
            key={i}
            visual={v}
            rapidMs={spec.timing.rapidMs}
            landingMs={spec.timing.landingMs}
          />
        ))}
      </span>
    </div>
  );
}

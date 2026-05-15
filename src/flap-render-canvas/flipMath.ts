/**
 * Project the CSS keyframes onto 2D scale-Y values.
 *
 * Original CSS:
 *   .lab-flap-front-top    { transform-origin: 50% 100%; }   // rotates 0 -> -90deg in first half
 *   .lab-flap-front-bottom { transform-origin: 50%   0%;
 *                            transform: rotateX(90deg); }    // rotates 90deg -> 0 in second half
 *
 * Translating rotateX(θ) into the apparent vertical foreshortening seen by a
 * top-down 2D renderer: scaleY = |cos(θ)|. Anchoring at the hinge means the
 * top/bottom halves are drawn at the same y-coordinate they normally occupy,
 * just compressed.
 *
 * Phase 1 (progress 0..0.5): front-top rotates 0 -> -90 (out of view).
 *   θ_top = -pi/2 * (progress / 0.5)
 *   topScaleY = cos(pi/2 * progress / 0.5) = cos(pi * progress)
 *   bottomScaleY = 0 (still edge-on)
 *
 * Phase 2 (progress 0.5..1): front-bottom rotates 90 -> 0 (into view).
 *   θ_bot = pi/2 * (1 - (progress - 0.5)/0.5) = pi/2 - pi*(progress - 0.5)
 *   bottomScaleY = cos(θ_bot) = sin(pi * (progress - 0.5))
 *   topScaleY = 0 (already vanished)
 */
export function computeHalfTransform(progress: number): { topScaleY: number; bottomScaleY: number } {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.5) {
    return { topScaleY: Math.cos(Math.PI * p), bottomScaleY: 0 };
  }
  return { topScaleY: 0, bottomScaleY: Math.sin(Math.PI * (p - 0.5)) };
}

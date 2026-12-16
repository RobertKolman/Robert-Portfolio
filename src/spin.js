// Three smooth fades in two turns, with full opacity at every second turn.
export function spinFrame(turns) {
  // A signed angle lets the wordmark return to zero along the shorter arc.
  const rotation = turns * 360 % 360;
  const angle = rotation > 180 ? rotation - 360 : rotation;
  const error = Math.abs(angle);
  const angleError = Math.round(error);
  const opacity = (1 + Math.cos(3 * Math.PI * turns)) / 2;
  const opacityPercent = Math.round(opacity * 100);
  const early = turns < 0.5;
  const hit = !early && error <= 12 && opacity >= 0.97;
  const perfect = angleError === 0 && opacityPercent === 100;
  const points = Math.round(50 * (1 - error / 180 + opacity));
  const score = early ? 0 : perfect ? 100 : Math.min(99, points);
  return {angle, angleError, opacity, opacityPercent, early, hit, score};
}

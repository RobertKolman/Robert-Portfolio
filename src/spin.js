// Three smooth fades in two turns, with full opacity at every second turn.
export function spinFrame(turns) {
  const angle = turns * 360 % 360;
  const angleError = Math.min(angle, 360 - angle);
  const opacity = (1 + Math.cos(3 * Math.PI * turns)) / 2;
  const early = turns < 0.5;
  const hit = !early && angleError <= 12 && opacity >= 0.97;
  const score = early ? 0 : Math.round(50 * (1 - angleError / 180 + opacity));
  return {angle, angleError: Math.round(angleError), opacity, opacityPercent: Math.round(opacity * 100), early, hit, score};
}

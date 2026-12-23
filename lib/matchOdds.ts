/**
 * The pre-match model from KickOff26 (backend/app/models/win_probability.py):
 * a rating gap sets each side's expected goals, and Poisson probabilities turn
 * those into a win, a draw or a loss. Neutral ground only.
 */
const baseGoals = 1.32;
const ratingScale = 0.52;
const clamp = (n: number) => Math.min(Math.max(n, 0.35), 2.75);

function poisson(goals: number, expected: number) {
  let p = Math.exp(-expected);
  for (let i = 1; i <= goals; i++) p *= expected / i;
  return p;
}

export function preMatch(ratingA: number, ratingB: number) {
  const gap = ratingA - ratingB;
  const a = clamp(baseGoals * Math.exp((gap * ratingScale) / 400));
  const b = clamp(baseGoals * Math.exp((-gap * ratingScale) / 400));
  let home = 0,
    draw = 0,
    away = 0;
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 10; j++) {
      const p = poisson(i, a) * poisson(j, b);
      if (i > j) home += p;
      else if (i === j) draw += p;
      else away += p;
    }
  // Evenly matched sides draw a little more often than Poisson alone suggests.
  const close = Math.abs(gap);
  if (close < 80) draw = Math.min(draw + 0.04 * (1 - close / 80), 0.38);
  const total = home + draw + away;
  return { home: home / total, draw: draw / total, away: away / total };
}

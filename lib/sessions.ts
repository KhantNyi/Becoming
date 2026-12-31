import type { Tracker, TimerConfig, RunningTimer, TimedSession, Log } from './model';

export function timerConfig(t: Tracker): TimerConfig {
  if (t.timer) return t.timer;
  switch (t.icon) {
    case 2:
    case 3:
    case 16:
      return { mode: 'stopwatch', minutes: 30 };
    case 7:
    case 19:
      return { mode: 'countdown', minutes: 20 };
    case 13:
      return { mode: 'countdown', minutes: 10 };
    case 14:
    case 20:
      return { mode: 'focus', minutes: 25 };
    default:
      return { mode: 'off', minutes: 15 };
  }
}
export const distanceGoal = (t: Tracker) => t.icon === 2 || t.icon === 16 || isDistance(t.unit);
export const isDistance = (unit?: string) => unit === 'km' || unit === 'mi';
export const isTime = (unit?: string) => unit === 'min' || unit === 'hr';
export const distanceAs = (amount: number, from: string, to: string) =>
  from === to ? amount : from === 'mi' ? amount * 1.609344 : amount / 1.609344;
export function amountFor(unit: string | undefined, s: TimedSession, other?: number) {
  if (!unit) return;
  if (isTime(unit))
    return Math.max(0.001, Number((s.seconds / (unit === 'min' ? 60 : 3600)).toFixed(3)));
  if (isDistance(unit))
    return s.distance && s.distanceUnit
      ? Math.max(0.001, Number(distanceAs(s.distance, s.distanceUnit, unit).toFixed(3)))
      : undefined;
  return other;
}

export const elapsedMs = (timer: RunningTimer, now: number) =>
  timer.elapsed + (timer.since === null ? 0 : Math.max(0, now - timer.since));

// Count wall time across backgrounding. Five-minute breaks never add to focus totals.
export function clock(timer: RunningTimer, now: number) {
  const ms = elapsedMs(timer, now);
  const limit = timer.minutes * 60000;
  const done = timer.mode === 'countdown' && ms >= limit;
  const cycle = limit + 300000;
  const rest = timer.mode === 'focus' && ms % cycle >= limit;
  const work =
    timer.mode === 'focus'
      ? Math.floor(ms / cycle) * limit + Math.min(limit, ms % cycle)
      : timer.mode === 'countdown'
        ? Math.min(ms, limit)
        : ms;
  const display =
    timer.mode === 'stopwatch'
      ? Math.floor(ms / 1000)
      : Math.ceil(
          (timer.mode === 'focus' ? (rest ? cycle : limit) - (ms % cycle) : Math.max(0, limit - ms)) /
            1000,
        );
  return { seconds: Math.floor(work / 1000), display, rest, done };
}
export function digits(seconds: number) {
  const hh = Math.floor(seconds / 3600);
  return [...(hh ? [hh] : []), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
export function duration(seconds: number) {
  const s = Math.round(seconds);
  return (
    [
      Math.floor(s / 3600) ? Math.floor(s / 3600) + 'h' : '',
      Math.floor(s / 60) % 60 ? (Math.floor(s / 60) % 60) + 'm' : '',
      s % 60 && s < 3600 ? (s % 60) + 's' : '',
    ]
      .filter(Boolean)
      .join(' ') || '0s'
  );
}
export const distanceLabel = (n: number, unit = 'km') => Number(n.toFixed(3)) + ' ' + unit;
export const sessionLabel = (s: TimedSession) =>
  duration(s.seconds) + (s.distance ? ' · ' + distanceLabel(s.distance, s.distanceUnit) : '');
export function totals(logs: Log[]) {
  let seconds = 0,
    km = 0,
    count = 0;
  for (const l of logs) {
    const s = l.session;
    if (s) {
      seconds += s.seconds;
      count++;
    }
    if (s?.distance && s.distanceUnit) km += distanceAs(s.distance, s.distanceUnit, 'km');
    else if (l.amount && l.unit && isDistance(l.unit)) km += distanceAs(l.amount, l.unit, 'km');
  }
  return { seconds, km, count, average: count ? Math.round(seconds / count) : 0 };
}

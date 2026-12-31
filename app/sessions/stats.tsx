'use client';
import { useState } from 'react';
import { type Tracker, type Log, date, monthStart, start, shift } from '../../lib/model';
import { totals, duration, distanceLabel, isDistance } from '../../lib/sessions';
import { useBecoming } from '../state';

function summary({ seconds, km }: ReturnType<typeof totals>) {
  return [seconds ? duration(seconds) : '', km ? distanceLabel(km) : ''].filter(Boolean).join(' · ');
}
export function SessionSummary({ logs }: { logs: Log[] }) {
  const text = summary(totals(logs));
  return text ? <small className="session-summary">{text}</small> : null;
}
export function SessionStats({ tracker, month }: { tracker?: Tracker; month?: string }) {
  const { db, today } = useBecoming();
  const [monthly, setMonthly] = useState(false);
  const [distance, setDistance] = useState(false);
  const history = db.logs.filter(
    (l) => (!tracker || tracker.id === l.tracker) && (l.session || isDistance(l.unit)),
  );
  if (!history.length) return null;
  const current = monthStart(today);
  const past = !!month && month !== current;
  const long = past || monthly;
  const from = long ? month || current : start(today, 'week');
  const until = long ? monthStart(from, 1) : shift(from, 7);
  const logs = history.filter((l) => l.day >= from && l.day < until);
  const total = totals(logs);
  const km = !!total.km && (!total.seconds || distance);
  const byDay = Array.from({ length: long ? 5 : 7 }, (_, i) => shift(from, i * (long ? 7 : 1)))
    .filter((key) => key < until)
    .map((key) => {
      const end = shift(key, long ? 7 : 1);
      const group = totals(logs.filter((l) => l.day >= key && l.day < end));
      const label = long
        ? shift(key, 1) === until
          ? key.slice(-2)
          : Number(key.slice(-2)) + '–' + Number(shift(end > until ? until : end, -1).slice(-2))
        : date(key).toLocaleDateString('en', { weekday: 'short' });
      return { label, value: km ? group.km : group.seconds };
    });
  const peak = Math.max(1e-6, ...byDay.map((d) => d.value));
  const breakdown = tracker
    ? []
    : db.trackers
        .map((t) => ({ t, ...totals(logs.filter((l) => l.tracker === t.id)) }))
        .filter((item) => item.seconds || item.km)
        .sort((a, b) => (km ? b.km - a.km : b.seconds - a.seconds));
  return (
    <section className="panel session-stats" aria-label="Session insights">
      <div className="session-line">
        <h2>{km ? 'Distance' : 'Time spent'}</h2>
        {past ? (
          <span>{date(from).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span>
        ) : (
          <div className="session-range">
            {['Week', 'Month'].map((label, i) => (
              <button key={label} aria-pressed={long === !!i} onClick={() => setMonthly(!!i)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {!!(total.seconds || total.km) ? (
        <>
          <div className="session-line session-total">
            <strong>{km ? distanceLabel(total.km) : duration(total.seconds)}</strong>
            {!!(total.km && total.seconds) && (
              <button className="link" onClick={() => setDistance(!km)}>
                Show {km ? 'time' : 'distance'}
              </button>
            )}
          </div>
          {total.count > 0 && (
            <small>
              {total.count} {total.count === 1 ? 'session' : 'sessions'} · {duration(total.average)}{' '}
              average{!km && total.km ? ' · ' + distanceLabel(total.km) : ''}
            </small>
          )}
          <div className="session-bars">
            {byDay.map(({ label, value }) => (
              <div key={label}>
                <span>{value ? (km ? Number(value.toFixed(3)) : duration(value)) : ''}</span>
                <i style={{ height: Math.max(3, (value / peak) * 85) }} data-filled={!!value} />
                <span>{label}</span>
              </div>
            ))}
          </div>
          {breakdown.length > 0 && (
            <div className="session-breakdown">
              {breakdown.length > 1 && (
                <small>
                  {breakdown[0].t.name} accounted for{' '}
                  {Math.round(
                    (km ? breakdown[0].km / total.km : breakdown[0].seconds / total.seconds) * 100,
                  )}
                  % of your {km ? 'distance' : 'timed activity'}.
                </small>
              )}
              {breakdown.map((item) => (
                <div className="session-line" key={item.t.id}>
                  <strong>{item.t.name}</strong>
                  <span>{summary(item)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="empty">No sessions or distances recorded this {long ? 'month' : 'week'}.</p>
      )}
    </section>
  );
}

import { weeks, formatAmount, fmt, goalGrowth, type Tracker } from '../lib/model';
import { useBecoming } from './state';
import { Illustration } from './illustrations';

export function Graph({ tracker, stat = false }: { tracker: Tracker; stat?: boolean }) {
  const { db, today } = useBecoming();
  const data = weeks(db, tracker.id, today),
    total = data.reduce((s, x) => s + x.n, 0),
    max = Math.max(...data.map((x) => x.n)) || 1;
  return (
    <section className="panel trend">
      {stat ? (
        <div className="row stat">
          <Illustration icon={tracker.icon} stage={goalGrowth(db, tracker).stage} />
          <div>
            <h2>
              {formatAmount(total)} {tracker.unit || (total === 1 ? 'log' : 'logs')}
            </h2>
            <small>Last four weeks</small>
          </div>
        </div>
      ) : (
        <h2>Weekly activity{tracker.unit ? ' · ' + tracker.unit : ''}</h2>
      )}
      <div className="chart">
        {data.map((d) => (
          <div key={d.from}>
            <b>{formatAmount(d.n)}</b>
            <i style={{ height: Math.max(2, ((stat ? 126 : 96) * d.n) / max) }} />
            <small>{fmt(d.from)}</small>
          </div>
        ))}
      </div>
      {!stat && <small>Weeks starting Monday · Last 4 weeks</small>}
    </section>
  );
}

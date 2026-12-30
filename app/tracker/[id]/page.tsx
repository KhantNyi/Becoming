'use client';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  schedule,
  summary,
  status,
  calendar,
  monthStart,
  date,
  fmt,
  shift,
  type Tracker,
} from '../../../lib/model';
import { useBecoming } from '../../state';
import { Editor, Pause, Past, History } from '../../trackers';
import { Scene, Icon, Heading } from '../../ui';
import { Graph } from '../../graph';

export default function TrackerPage() {
  const { id } = useParams<{ id: string }>(),
    params = useSearchParams();
  const { db, today } = useBecoming(),
    t = db.trackers.find((t) => t.id === id),
    key = params.get('day');
  if (!t) return <p className="empty">Tracker unavailable in this profile.</p>;
  const start =
    key && key <= today && /^\d{4}-\d\d-\d\d$/.test(key) && Number.isFinite(+date(key)) ? key : '';
  return <Detail t={t} key={id + start} start={start} />;
}
function Detail({ t, start }: { t: Tracker; start: string }) {
  const { db, today, modal, log } = useBecoming(),
    router = useRouter();
  const [month, setMonth] = useState(monthStart(start || today)),
    [selected, select] = useState(start);
  const reveal = (key: string) => {
    setMonth(monthStart(key));
    select(key);
  };
  const past = () => modal('Add a past log', <Past t={t} selected={selected} reveal={reveal} />);
  const { days, active, total, offset } = calendar(db, t.id, month);
  const current = month === monthStart(today),
    label = date(month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const done = status(db, t, today).done && t.period === 'day' && t.target === 1;
  const metric = summary(db, t, today);
  function move(n: number) {
    select('');
    setMonth(monthStart(month, n));
  }
  function pick(key: string) {
    select(key === selected ? '' : key);
    if (selected !== key && matchMedia('(max-width:760px)').matches)
      requestAnimationFrame(() =>
        document.querySelector('.daylogs')?.scrollIntoView({ block: 'nearest' }),
      );
  }
  return (
    <div className="tracker">
      <div className="head">
        <button className="link" onClick={() => router.push('/')}>
          <Icon name="back" size={18} />
          Home
        </button>
        <div className="row">
          <Pause t={t} />
          <button
            className="secondary"
            data-action="edit"
            onClick={() => modal('Edit tracker', <Editor t={t} />)}
          >
            <Icon name="pencil" size={17} />
            Edit
          </button>
        </div>
      </div>
      <section className="feature">
        <div className="intro">
          <small>{schedule(t)}</small>
          <h1>{t.name}</h1>
          {t.description && <p>{t.description}</p>}
          <div className="metric">
            {metric === schedule(t)
              ? '0 of ' + t.target + ' ' + (t.period === 'day' ? 'today' : 'this ' + t.period)
              : metric}
          </div>
          {!t.paused && (
            <div className="row">
              {!done && (
                <button
                  className="primary"
                  onClick={async () => {
                    if (await log(t)) reveal(today);
                  }}
                >
                  <Icon name="add" size={18} />
                  Log now
                </button>
              )}
              <button data-action="past" className="secondary" onClick={past}>
                <Icon name="clock" size={17} />
                Past date
              </button>
            </div>
          )}
        </div>
        <Scene icon={t.icon} />
      </section>
      <div className="analytics">
        <section className="panel calendar">
          <Heading title={label}>
            {(!current || selected) && (
              <button className="link" onClick={() => reveal(today)}>
                Today
              </button>
            )}
            <button
              data-action="prev-month"
              aria-label="Previous month"
              className="circle"
              onClick={() => move(-1)}
            >
              <Icon name="back" size={18} />
            </button>
            <button
              data-action="next-month"
              disabled={current}
              aria-label="Next month"
              className="circle"
              onClick={() => move(1)}
            >
              <Icon name="arrow" size={18} />
            </button>
          </Heading>
          <div className="dates">
            {'MTWTFSS'.split('').map((d, i) => (
              <small key={i}>{d}</small>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={i} />
            ))}
            {days.map(({ key, count }, i) => (
              <button
                key={key}
                aria-label={fmt(key, true) + ', ' + count + ' logs'}
                className={[
                  'day',
                  key === today ? 'today' : '',
                  count ? 'hit' : '',
                  count > 1 ? 'multi' : '',
                ].join(' ')}
                disabled={key > today}
                aria-pressed={selected === key}
                onClick={() => pick(key)}
              >
                {i + 1}
                {count > 1 && <sup>{count}</sup>}
              </button>
            ))}
          </div>
          <div className="month-summary">
            <span>
              {total} {total === 1 ? 'log' : 'logs'}
            </span>
            <span>
              {active} active {active === 1 ? 'day' : 'days'}
            </span>
          </div>
        </section>
        <Graph tracker={t} />
        <section className="panel daylogs">
          <Heading title={selected ? fmt(selected, true) : 'Monthly history'}>
            {selected && (
              <button className="link" onClick={() => select('')}>
                All days
              </button>
            )}
          </Heading>
          {!t.paused && selected && selected < today && (
            <button className="secondary" onClick={past}>
              Add on this day
            </button>
          )}
          <History
            compact
            logs={db.logs.filter(
              (l) =>
                l.tracker === t.id &&
                (selected ? l.day === selected : l.day.startsWith(month.slice(0, 7))),
            )}
          />
        </section>
      </div>
    </div>
  );
}

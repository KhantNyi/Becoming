'use client';
import { SessionStats } from '../../sessions/stats';
import { Start } from '../../sessions/controls';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  schedule,
  onceDaily,
  formatAmount,
  sumFor,
  goalGrowth,
  illustrations,
  logLabel,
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
import { GoalPicture } from '../../illustrations';
import { Icon, Heading } from '../../ui';
import { MeasureLog } from '../../measure';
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
    label = date(month).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  const done = status(db, t, today).done && onceDaily(t);
  const metric = summary(db, t, today);
  const growth = goalGrowth(db, t);
  const [view, preview] = useState<{ total: number; stage: number }>();
  const stage = view?.total === growth.total ? view.stage : growth.stage;
  const ahead = growth.steps[stage] - growth.total;
  const picture = illustrations[t.icon][stage + 1];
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
        <button className="link" onClick={() => router.push('/goals')}>
          <Icon name="back" size={18} />
          My goals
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
      <section className="goal-feature">
        <div className="intro">
          <h1>{t.name}</h1>
          <small>
            {schedule(t)} · {logLabel(growth.total)}
          </small>
          {t.description && <p>{t.description}</p>}
        </div>
        <div className="evolution">
          <GoalPicture key={t.icon + '-' + stage} t={t} stage={stage} />
          <div className="steps" role="group" aria-label="Preview goal milestones">
            {growth.steps.map((n, i) => (
              <button
                key={n}
                type="button"
                aria-pressed={i === stage}
                aria-current={i === growth.stage ? 'step' : undefined}
                className={i <= growth.stage ? 'earned' : ''}
                onClick={() => preview({ stage: i, total: growth.total })}
              >
                {n ? logLabel(n) : 'Start'}
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {picture} ·{' '}
            {ahead > 0
              ? logLabel(ahead) + ' to go'
              : stage < growth.stage
                ? 'Earlier stage'
                : growth.next
                  ? logLabel(growth.remaining) + ' to next stage'
                  : 'Fully grown'}
          </p>
        </div>
        <div className="goal-controls">
          {metric !== schedule(t) && <strong>{metric}</strong>}
          {!t.paused && (
            <div className="row">
              {!done && (
                <button
                  className="primary"
                  onClick={async () => {
                    if (t.unit)
                      modal('Log ' + t.name, <MeasureLog t={t} onSaved={() => reveal(today)} />);
                    else if (await log(t)) reveal(today);
                  }}
                >
                  <Icon name="add" size={18} />
                  {status(db, t, today).done ? 'Log again' : 'Log now'}
                </button>
              )}
              <Start t={t} />
              <button data-action="past" className="secondary" onClick={past}>
                <Icon name="clock" size={17} />
                Past date
              </button>
            </div>
          )}
        </div>
      </section>
      <SessionStats tracker={t} month={month} />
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
            {t.unit && (
              <span>
                {formatAmount(sumFor(db.logs, t, month, shift(monthStart(month, 1), -1)))} {t.unit}
              </span>
            )}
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

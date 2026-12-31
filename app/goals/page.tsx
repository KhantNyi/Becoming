'use client';
import { Start } from '../sessions/controls';
import { useRouter } from 'next/navigation';
import {
  type Tracker,
  status,
  schedule,
  goalGrowth,
  logLabel,
  formatAmount,
  fmt,
  shift,
  illustrations,
} from '../../lib/model';
import { useBecoming } from '../state';
import { Pause, Editor } from '../trackers';
import { Icon } from '../ui';
import { GoalPicture } from '../illustrations';

function GoalCard({ t }: { t: Tracker }) {
  const { db, modal, log, today, busy } = useBecoming();
  const router = useRouter();
  const open = () => router.push('/tracker/' + t.id);
  const { n, done } = status(db, t, today);
  const { total, stage, next } = goalGrowth(db, t);
  const latest = db.logs.find((l) => l.tracker === t.id);
  const lastDate =
    latest &&
    (latest.day === today
      ? 'today'
      : latest.day === shift(today, -1)
        ? 'yesterday'
        : fmt(latest.day, latest.day.slice(0, 4) !== today.slice(0, 4)));
  const activity = lastDate ? 'Last logged ' + lastDate : 'No logs yet';
  const flexible = t.period === 'any';
  const preview =
    t.description?.trim() ||
    (latest
      ? logLabel(total) + ' · ' + (flexible ? schedule(t) : activity)
      : next
        ? 'Unlock “' + illustrations[t.icon][stage + 2] + '” after ' + logLabel(next) + '.'
        : schedule(t));
  const period = t.period === 'day' ? 'today' : 'this ' + t.period;
  const progress = flexible
    ? activity
    : !t.unit && t.target === 1
      ? schedule(t)
      : formatAmount(n) + ' / ' + formatAmount(t.target) + (t.unit ? ' ' + t.unit : '') + ' ' + period;

  return (
    <article className="goal-card" data-complete={done} aria-label={t.name}>
      <button
        data-action="detail"
        aria-label={'View ' + t.name + ' history'}
        aria-describedby={'preview-' + t.id}
        className="goal-open"
        onClick={open}
      >
        <GoalPicture t={t} stage={stage} />
        <span className="goal-copy">
          <strong>{t.name}</strong>
          <span id={'preview-' + t.id}>{preview}</span>
        </span>
      </button>
      <button
        className="goal-edit muted"
        data-action="edit"
        aria-label={'Edit ' + t.name}
        title="Edit goal"
        onClick={() => modal('Edit tracker', <Editor t={t} />)}
      >
        <Icon name="more" size={24} />
      </button>
      <div className="goal-actions">
        <div className="goal-progress">
          <span>{progress}</span>
          {!flexible && (
            <div
              className="goal-track"
              role="progressbar"
              aria-label={t.name + ' progress'}
              aria-valuenow={Math.min(n, t.target)}
              aria-valuemax={t.target}
              aria-valuetext={done ? 'Target reached · ' + progress : progress}
            >
              <div style={{ width: Math.min(100, (100 * n) / t.target) + '%' }} />
            </div>
          )}
        </div>
        <Start t={t} />
        {t.paused ? (
          <Pause t={t} />
        ) : (
          <button
            disabled={busy}
            className="goal-log"
            aria-label={(done ? 'Logged · View ' : 'Log ') + t.name}
            onClick={() => (done ? open() : log(t))}
          >
            <Icon name={done ? 'check' : 'add'} size={18} />
            {done ? 'Logged' : 'Log'}
          </button>
        )}
      </div>
    </article>
  );
}

export default function Goals() {
  const { db } = useBecoming();
  if (!db.trackers.length)
    return <p className="empty">Add a goal to see its illustration grow here.</p>;
  return (
    <>
      {[false, true].map((paused) => {
        const group = db.trackers.filter((t) => t.paused === paused);
        if (!group.length) return null;
        return (
          <section key={String(paused)}>
            {paused && <h3>Paused</h3>}
            <div className="goal-gallery">
              {group.map((t) => (
                <GoalCard t={t} key={t.id} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  templates,
  onceDaily,
  formatAmount,
  validAmount,
  thresholds,
  goalGrowth,
  tracker,
  summary,
  schedule,
  status,
  day,
  time,
  fmt,
  shift,
  count,
  type TimerConfig,
  type Tracker,
  type Log,
  type Period,
  type Preferences,
} from '../lib/model';
import { useBecoming } from './state';
import { MeasurementFields, AmountField } from './measure';
import { Heading, Icon } from './ui';
import { Illustration, IllustrationPicker, GoalPicture } from './illustrations';
import { Start, TimerSettings } from './sessions/controls';
import { sessionLabel, isTime, isDistance } from '../lib/sessions';

export function Add() {
  const { modal } = useBecoming();
  return (
    <button className="primary" data-action="add" onClick={() => modal('Add a goal', <Picker />)}>
      <Icon name="add" />
      Add goal
    </button>
  );
}
function Picker() {
  const { modal } = useBecoming();
  const [query, search] = useState('');
  function pick(icon: number) {
    const item = tracker(icon);
    if (icon === 4) item.name = '';
    modal('Set up goal', <Editor t={item} />);
  }
  return (
    <>
      <input
        type="search"
        id="find"
        placeholder="Search goals"
        aria-label="Search trackers"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <h3>Ready to use</h3>
      <div className="picker">
        {templates.map(
          ([name], i) =>
            i !== 4 &&
            name
              .toLowerCase()
              .replace(/[-\s]/g, '')
              .includes(query.toLowerCase().replace(/[-\s]/g, '')) && (
              <button key={i} className="sample" data-id={i} onClick={() => pick(i)}>
                <Illustration icon={i} stage={i === 16 ? 0 : 1} />
                {name}
              </button>
            ),
        )}
      </div>
      <button data-id="4" className="primary full" onClick={() => pick(4)}>
        <Icon name="add" />
        Create your own
      </button>
    </>
  );
}
export function Editor({ t }: { t: Tracker }) {
  const { db, save, close, tell, modal, busy, startTimer } = useBecoming();
  const [period, setPeriod] = useState(t.period),
    [reminder, setReminder] = useState(!!t.reminder);
  const [icon, choose] = useState(t.icon);
  if (db.timer?.tracker === t.id)
    return (
      <>
        <p>Finish or discard the session before editing this goal.</p>
        <button
          className="primary full"
          onClick={() => {
            close();
            startTimer(t);
          }}
        >
          Open session
        </button>
      </>
    );
  const existing = db.trackers.some((item) => item.id === t.id);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      name = String(f.get('name')).trim();
    if (!name) return;
    const item = {
      ...t,
      name,
      period,
      icon,
      timer: {
        mode: String(f.get('timer')) as TimerConfig['mode'],
        minutes: Number(f.get('minutes') || t.timer?.minutes || 25),
      },
      unit: String(f.get('unit') === 'custom' ? f.get('customUnit') : f.get('unit') || '').trim(),
      target: period === 'any' ? 1 : Number(f.get('target')),
      description: String(f.get('description')).trim(),
      pinned: f.has('pin'),
      reminder: reminder ? String(f.get('clock')) : '',
    };
    item.milestones =
      existing && db.logs.some((l) => l.tracker === t.id)
        ? (t.milestones ?? thresholds(t))
        : thresholds(item);
    if (
      await save({
        ...db,
        trackers: existing
          ? db.trackers.map((a) => (a.id === t.id ? item : a))
          : [...db.trackers, item],
      })
    ) {
      close();
      tell('Goal saved');
    }
  }
  return (
    <form id="editor" onSubmit={submit}>
      <label>
        Name
        <input
          name="name"
          required
          pattern=".*\S.*"
          maxLength={52}
          placeholder="What would you like to track?"
          defaultValue={t.name}
        />
      </label>
      <label>
        Description (optional)
        <input
          name="description"
          maxLength={240}
          placeholder="Why this matters to you"
          defaultValue={t.description}
        />
      </label>
      <IllustrationPicker selected={icon} onChange={choose} />
      <label>
        How often?
        <select name="period" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
          {['day', 'week', 'month', 'any'].map((v, i) => (
            <option key={v} value={v}>
              {['Daily', 'Weekly', 'Monthly', 'Whenever I want'][i]}
            </option>
          ))}
        </select>
      </label>
      <MeasurementFields t={t} period={period} />
      <TimerSettings t={t} />
      <label className="toggle">
        Show on Home
        <input name="pin" type="checkbox" defaultChecked={t.pinned} />
      </label>
      <label className="toggle">
        In-app reminder
        <input
          name="remind"
          type="checkbox"
          checked={reminder}
          onChange={(e) => setReminder(e.target.checked)}
        />
      </label>
      {reminder && (
        <label id="reminder-time">
          Show when I open the app after
          <input type="time" name="clock" defaultValue={t.reminder || '09:00'} required />
        </label>
      )}
      <button className="primary full" disabled={busy}>
        Save goal
      </button>
      {existing && (
        <button
          type="button"
          className="danger full"
          onClick={() => modal('Delete tracker?', <Remove t={t} />)}
        >
          Delete tracker
        </button>
      )}
    </form>
  );
}
function Remove({ t }: { t: Tracker }) {
  const { db, save, close, tell, busy } = useBecoming();
  const router = useRouter();
  async function remove() {
    if (
      await save({
        ...db,
        trackers: db.trackers.filter((a) => a.id !== t.id),
        logs: db.logs.filter((a) => a.tracker !== t.id),
      })
    ) {
      close();
      router.replace('/goals');
      tell('Tracker deleted');
    }
  }
  return (
    <>
      <p>
        Remove {t.name} and its logs? This also removes their drops from your plant. Pause to keep your
        history.
      </p>
      <button className="danger full" disabled={busy} onClick={remove}>
        Delete tracker
      </button>
      <button className="secondary full" onClick={close}>
        Cancel
      </button>
    </>
  );
}
export function Customize() {
  const { db, save, close, email } = useBecoming();
  const active = db.trackers.filter((t) => !t.paused);
  const [drag, setDrag] = useState('');
  const update = (key: keyof Pick<Preferences, 'thought' | 'notes' | 'motion' | 'recent'>) =>
    save({ ...db, prefs: { ...db.prefs, [key]: !db.prefs[key] } });
  function move(id: string, index: number) {
    if (index < 0 || index >= active.length) return;
    const trackers = db.trackers.slice(),
      from = trackers.findIndex((a) => a.id === id),
      to = trackers.indexOf(active[index]);
    if (from < 0 || from === to) return;
    trackers.splice(to, 0, trackers.splice(from, 1)[0]);
    save({ ...db, trackers });
  }
  return (
    <>
      <p className="help">Choose what appears on your dashboard.</p>
      {(['thought', 'recent', 'notes', 'motion'] as const).map((key, i) => (
        <label key={key} className="toggle">
          {['Today’s thought', 'Recent activity', 'Quick note', 'Animations'][i]}
          <input type="checkbox" name={key} checked={db.prefs[key]} onChange={() => update(key)} />
        </label>
      ))}
      <h3>Quick log</h3>
      <div className="sorting">
        {active.map((t, i) => (
          <div
            key={t.id}
            className="entry"
            draggable
            onDragStart={() => setDrag(t.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => move(drag, i)}
          >
            <Illustration icon={t.icon} stage={goalGrowth(db, t).stage} />
            <strong className="fill">{t.name}</strong>
            {(['up', 'down'] as const).map((dir) => (
              <button
                key={dir}
                className="muted"
                data-action={dir}
                aria-label={'Move ' + dir}
                onClick={() => move(t.id, i + (dir === 'up' ? -1 : 1))}
              >
                <Icon name={dir} />
              </button>
            ))}
            <input
              aria-label={'Show ' + t.name}
              type="checkbox"
              checked={t.pinned}
              onChange={() =>
                save({
                  ...db,
                  trackers: db.trackers.map((a) => (a === t ? { ...a, pinned: !t.pinned } : a)),
                })
              }
            />
          </div>
        ))}
      </div>
      <button className="primary full" onClick={close}>
        Done
      </button>
      <p className="help">
        {email ? 'Signed in as ' + email : 'Guest changes last until exit or refresh.'}
      </p>
    </>
  );
}
export function Pause({ t }: { t: Tracker }) {
  const { db, save, tell } = useBecoming();
  return (
    <button
      data-action="pause"
      disabled={db.timer?.tracker === t.id}
      className="link"
      onClick={async () => {
        if (
          await save({
            ...db,
            trackers: db.trackers.map((a) => (a === t ? { ...t, paused: !t.paused } : a)),
          })
        )
          tell(t.paused ? 'Tracker resumed' : 'Tracker paused');
      }}
    >
      {t.paused ? 'Resume' : 'Pause'}
    </button>
  );
}
export function Tile({ t }: { t: Tracker }) {
  const { db, today, log, busy } = useBecoming();
  const { done } = status(db, t, today);
  const locked = done && onceDaily(t);
  const growth = goalGrowth(db, t);
  return (
    <article className={'tile ' + (done ? 'complete' : '')}>
      <button
        className="tile-main"
        aria-label={(locked ? 'Completed ' : done ? 'Log again ' : 'Log ') + t.name}
        disabled={locked || busy}
        onClick={() => log(t)}
      >
        <GoalPicture t={t} stage={growth.stage} />
        <strong>{t.name}</strong>
        <small>{summary(db, t, today)}</small>
        <span aria-hidden className={'plus ' + (done ? 'done' : '')}>
          <Icon name={done ? 'check' : 'add'} />
        </span>
      </button>
      <Start t={t} />
    </article>
  );
}
export function History({ logs, compact = false }: { logs: Log[]; compact?: boolean }) {
  const { db, modal, today } = useBecoming(),
    router = useRouter();
  const [limit, more] = useState(50);
  if (!logs.length) return <p className="empty">No entries yet.</p>;
  return (
    <>
      {logs.slice(0, limit).map((l) => {
        const t = db.trackers.find((t) => t.id === l.tracker);
        if (!t) return null;
        const edit = () => modal(t.name, <Entry item={l} t={t} />);
        return (
          <div key={l.id} className="entry log-row">
            <button className="fill row" data-action="entry" onClick={edit}>
              <Illustration icon={t.icon} stage={goalGrowth(db, t).stage} />
              <span className="fill">
                <strong>{t.name}</strong>
                {l.session && <small>{sessionLabel(l.session)}</small>}
                {l.unit && l.amount && (!l.session || (!isTime(l.unit) && !isDistance(l.unit))) && (
                  <small>
                    {formatAmount(l.amount)} {l.unit}
                  </small>
                )}
                {l.memo && <small>{l.memo}</small>}
              </span>
              <small>
                {l.day === today
                  ? 'Today'
                  : l.day === shift(today, -1)
                    ? 'Yesterday'
                    : fmt(l.day, l.day.slice(0, 4) !== today.slice(0, 4))}
                , {time(l.at)}
              </small>
            </button>
            <button
              className="muted"
              onClick={compact ? edit : () => router.push('/tracker/' + t.id)}
              aria-label={compact ? 'Edit entry' : 'View history'}
            >
              <Icon name={compact ? 'pencil' : 'arrow'} size={17} />
            </button>
          </div>
        );
      })}
      {logs.length > limit && (
        <button className="link" onClick={() => more(limit + 50)}>
          Show more
        </button>
      )}
    </>
  );
}
function Entry({ item, t }: { item: Log; t: Tracker }) {
  const { db, save, close, tell, busy } = useBecoming(),
    router = useRouter();
  const fixed = item.session && (isDistance(item.unit) || isTime(item.unit));
  async function update(memo?: string, amount?: number) {
    if (item.unit && memo !== undefined && !validAmount(amount)) return;
    const logs =
      memo === undefined
        ? db.logs.filter((l) => l.id !== item.id)
        : db.logs.map((l) => (l.id === item.id ? { ...l, memo, ...(l.unit ? { amount } : {}) } : l));
    if (await save({ ...db, logs })) {
      close();
      tell(
        memo === undefined ? 'Entry removed' : 'Entry updated',
        memo === undefined ? () => save(db) : undefined,
      );
    }
  }
  return (
    <form
      id="entryForm"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        update(String(f.get('memo')).trim(), fixed ? item.amount : Number(f.get('amount')));
      }}
    >
      <div className="entry-scene">
        <Illustration icon={t.icon} stage={goalGrowth(db, t).stage} />
      </div>
      <p>
        {fmt(item.day, true)} · {time(item.at)}
      </p>
      {item.session && <p>{sessionLabel(item.session)}</p>}
      {!fixed && item.unit && <AmountField unit={item.unit} value={item.amount} />}
      <textarea
        aria-label="Log note"
        name="memo"
        maxLength={2000}
        defaultValue={item.memo}
        placeholder="Anything to remember about this one?"
      />
      <button className="primary full" disabled={busy}>
        Save entry
      </button>
      <button
        type="button"
        className="secondary full"
        onClick={() => {
          close();
          router.push('/tracker/' + t.id + '?day=' + item.day);
        }}
      >
        View in calendar
      </button>
      <button type="button" className="danger full" disabled={busy} onClick={() => update()}>
        Delete entry
      </button>
    </form>
  );
}
export function Past({
  t,
  selected,
  reveal,
}: {
  t: Tracker;
  selected: string;
  reveal: (key: string) => void;
}) {
  const { db, log, busy, today } = useBecoming();
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      at = new Date(f.get('day') + 'T' + f.get('time'));
    if (+at > Date.now()) {
      setError('Choose a time in the past.');
      return;
    }
    if (onceDaily(t) && count(db, t.id, day(at), day(at))) {
      setError('Already logged for this day.');
      return;
    }
    if (await log(t, at, String(f.get('memo')), Number(f.get('amount')))) reveal(day(at));
  }
  return (
    <form id="past" onSubmit={submit}>
      <h3>{t.name}</h3>
      <label>
        Date
        <input
          required
          type="date"
          name="day"
          max={today}
          defaultValue={selected && selected < today ? selected : shift(today, -1)}
        />
      </label>
      <label>
        Time
        <input required type="time" name="time" defaultValue="12:00" />
      </label>
      {t.unit && <AmountField unit={t.unit} />}
      <label>
        Note (optional)
        <input name="memo" maxLength={120} />
      </label>
      <p className="error" role="alert">
        {error}
      </p>
      <button className="primary full" disabled={busy}>
        Save log
      </button>
    </form>
  );
}

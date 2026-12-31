'use client';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  goalGrowth,
  plantGrowth,
  validAmount,
  type Tracker,
  type RunningTimer,
  type TimedSession,
} from '../../lib/model';
import {
  amountFor,
  clock,
  digits,
  distanceGoal,
  elapsedMs,
  isDistance,
  isTime,
  duration,
} from '../../lib/sessions';
import { useBecoming } from '../state';
import { Icon } from '../ui';
import { Illustration, Plant } from '../illustrations';
import { Photo, allowed, validatePhoto } from '../notes/memory';
import { AmountField } from '../measure';

function useRain(playing: boolean) {
  const [sound, setSound] = useState<AudioContext>();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    if (!sound) return;
    if (playing) void sound.resume();
    else void sound.suspend();
  }, [playing, sound]);
  useEffect(
    () => () => {
      if (sound) void sound.close();
    },
    [sound],
  );
  function toggle() {
    if (sound) {
      setSound(undefined);
      return;
    }
    try {
      const ctx = new AudioContext();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < channel.length; i++) {
        last = 0.965 * last + 0.035 * (Math.random() * 2 - 1);
        channel[i] = last * 0.36;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(ctx.destination);
      source.start();
      setSound(ctx);
    } catch {
      setUnavailable(true);
    }
  }
  return { on: !!sound, toggle, unavailable };
}

export function Timer({
  timer,
  expanded,
  error,
}: {
  timer: RunningTimer;
  expanded: boolean;
  error: string;
}) {
  const { db, save, busy, showTimer } = useBecoming();
  const t = db.trackers.find((t) => t.id === timer.tracker);
  const [now, tick] = useState(Date.now);
  const [confirm, discard] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const state = clock(timer, Math.max(now, timer.since ?? 0));
  const reviewing = timer.reviewing || state.done;
  const running = timer.since !== null && !reviewing;
  const rain = useRain(running && !state.rest);
  const plant = useMemo(() => plantGrowth(db), [db]);
  const name = t?.name ?? 'Session';
  const art = useMemo(
    () => t && <Illustration icon={t.icon} stage={goalGrowth(db, t).stage} />,
    [db, t],
  );
  useEffect(() => {
    if (!running) return;
    const update = () => tick(Date.now());
    update();
    const interval = setInterval(update, 500);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    };
  }, [running]);
  useEffect(() => {
    const el = dialog.current!;
    if (expanded) {
      el.showModal();
      el.scrollTop = 0;
    } else el.close();
    return () => el.close();
  }, [expanded]);
  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [reviewing, confirm]);
  async function change(action: 'pause' | 'resume' | 'finish' | 'discard') {
    const now = Date.now();
    const next =
      action === 'discard'
        ? null
        : {
            ...timer,
            elapsed: elapsedMs(timer, now),
            since: action === 'resume' ? now : null,
            reviewing: action === 'finish',
          };
    if (await save({ ...db, timer: next })) {
      tick(Date.now());
      if (action === 'discard') showTimer(false);
      if (action === 'finish') showTimer(true);
    }
  }
  const minimize = () => {
    discard(false);
    showTimer(false);
  };
  const toggle = (
    <button
      className={expanded ? 'secondary' : 'circle'}
      disabled={busy}
      aria-label={running ? 'Pause session' : 'Resume session'}
      onClick={() => change(running ? 'pause' : 'resume')}
    >
      <Icon name={running ? 'pause' : 'play'} size={19} />
      {expanded && (running ? 'Pause' : 'Resume')}
    </button>
  );
  const finish = (
    <button
      className={expanded ? 'primary' : 'circle timer-stop'}
      disabled={busy}
      aria-label="Finish session"
      onClick={() => change('finish')}
    >
      <Icon name="stop" size={18} />
      {expanded && 'Finish'}
    </button>
  );
  const label =
    timer.mode === 'focus'
      ? state.rest
        ? 'Break'
        : 'Focus'
      : timer.mode === 'countdown'
        ? 'Countdown'
        : 'Stopwatch';
  return (
    <>
      {!expanded && (
        <aside className="mini-timer" aria-label="Active session">
          <button
            className="expand-timer"
            aria-label={'Open ' + name + ' session'}
            onClick={() => showTimer(true)}
          >
            {art}
            <strong>{name}</strong>
            <span>
              {reviewing ? 'Review' : digits(state.display)}
              {!reviewing && (!running || state.rest) && <small>{running ? 'Break' : 'Paused'}</small>}
            </span>
          </button>
          {!reviewing && (
            <>
              {toggle}
              {finish}
            </>
          )}
        </aside>
      )}
      <dialog
        ref={dialog}
        className="session-screen"
        aria-label={name + ' session'}
        onCancel={(e) => {
          e.preventDefault();
          minimize();
        }}
      >
        <div className="session-wrap">
          <div className="session-head">
            <button className="circle" aria-label="Minimize session" onClick={minimize}>
              <Icon name="down" />
            </button>
            <h2>{reviewing ? 'Save ' + name : name}</h2>
            {!reviewing ? (
              <button
                className="circle"
                aria-pressed={rain.on}
                aria-label="Ambient sound"
                title="Ambient sound"
                disabled={rain.unavailable}
                onClick={rain.toggle}
              >
                <Icon name="sound" />
              </button>
            ) : (
              <span />
            )}
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div hidden={confirm} className="session-main">
            {t && reviewing ? (
              <Review
                tracker={t}
                timer={timer}
                seconds={state.seconds}
                art={art}
                resume={() => change('resume')}
                done={state.done}
              />
            ) : (
              <>
                <div className={'timer-stage ' + (running ? 'running' : '')}>
                  {art}
                  <div className={'timer-digits' + (state.display >= 3600 ? ' long' : '')} role="timer">
                    {digits(state.display)}
                  </div>
                  <span className="timer-state" role="status">
                    {running ? '' : 'Paused · '}
                    {label}
                  </span>
                  {timer.mode === 'focus' && (
                    <small>
                      {duration(state.seconds)} focused · {timer.minutes} min focus / 5 min break
                    </small>
                  )}
                  {rain.unavailable && <small>Sound isn’t available on this device.</small>}
                  <div className="timer-controls">
                    {toggle}
                    {finish}
                  </div>
                  <Plant species={plant.species} stage={plant.stage} />
                </div>
              </>
            )}
            <button className="link discard" disabled={busy} onClick={() => discard(true)}>
              Discard session
            </button>
          </div>
          {confirm && (
            <div className="timer-discard">
              <h3>Discard this session?</h3>
              <p>This will clear the timer without logging it.</p>
              <button className="danger full" disabled={busy} onClick={() => change('discard')}>
                Discard without saving
              </button>
              <button className="link full" onClick={() => discard(false)}>
                Keep session
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}

function Review({
  tracker: t,
  timer,
  seconds,
  art,
  resume,
  done,
}: {
  tracker: Tracker;
  timer: RunningTimer;
  seconds: number;
  art: React.ReactNode;
  resume: () => void;
  done: boolean;
}) {
  const { busy, log } = useBecoming();
  const [photo, attach] = useState<File>();
  const [working, work] = useState(false);
  const [error, warn] = useState('');
  const canMeasure = distanceGoal(t);
  const other = t.unit && !isTime(t.unit) && !isDistance(t.unit);
  async function choose(file?: File) {
    if (!file) return;
    warn('');
    work(true);
    try {
      await validatePhoto(file);
      attach(file);
    } catch {
      warn('Choose a valid image up to 15 MB.');
    } finally {
      work(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || working) return;
    const f = new FormData(e.currentTarget);
    const time = Number(f.get('minutes')) * 60 + Number(f.get('seconds'));
    if (!Number.isSafeInteger(time) || time < 1)
      return warn('Enter a duration of at least one second.');
    const session: TimedSession = { mode: timer.mode, seconds: time };
    if (canMeasure && f.get('distance')) {
      const n = Number(f.get('distance'));
      if (!validAmount(n)) return warn('Enter a positive distance or leave it empty.');
      session.distance = n;
      session.distanceUnit = f.get('distanceUnit') === 'mi' ? 'mi' : 'km';
    }
    const amount = amountFor(t.unit, session, Number(f.get('amount')));
    warn('');
    await log(t, new Date(), String(f.get('memo')).trim(), amount, { session, photo });
  }
  const initial = Math.max(1, seconds);
  return (
    <form className="session-review" onSubmit={submit}>
      {art}
      {done && (
        <p className="timer-state" role="status">
          Countdown complete
        </p>
      )}
      <fieldset>
        <legend>{timer.mode === 'focus' ? 'Focus time' : 'Duration'}</legend>
        <div className="timer-fields">
          <label>
            <input
              name="minutes"
              aria-label="Minutes"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              required
              defaultValue={Math.floor(initial / 60)}
            />
            min
          </label>
          <label>
            <input
              name="seconds"
              aria-label="Seconds"
              type="number"
              min="0"
              max="59"
              step="1"
              inputMode="numeric"
              required
              defaultValue={initial % 60}
            />
            sec
          </label>
        </div>
      </fieldset>
      {canMeasure && (
        <fieldset>
          <legend>Distance (optional)</legend>
          <div className="timer-fields">
            <input
              type="number"
              name="distance"
              aria-label="Distance"
              inputMode="decimal"
              step="0.001"
              min="0.001"
              max="1000000000"
              placeholder="0"
            />
            <select
              name="distanceUnit"
              aria-label="Distance unit"
              defaultValue={t.unit === 'mi' ? 'mi' : 'km'}
            >
              <option>km</option>
              <option>mi</option>
            </select>
          </div>
          {isDistance(t.unit) && (
            <small>Leave blank to save time without adding to your distance target.</small>
          )}
        </fieldset>
      )}
      {other && <AmountField unit={t.unit!} />}
      <label>
        How did it go?
        <textarea name="memo" maxLength={2000} placeholder="Optional reflection" />
      </label>
      {photo ? (
        <div className="vision-preview">
          <Photo id="draft" alt="Session photo" draft={photo} />
          <button
            type="button"
            className="circle"
            aria-label="Remove photo"
            onClick={() => attach(undefined)}
          >
            <Icon name="close" />
          </button>
        </div>
      ) : (
        <label className="attach">
          <Icon name="camera" />
          Add photo
          <input
            type="file"
            accept={allowed.join(',')}
            disabled={busy || working}
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
      )}
      <small>A photo or reflection also saves a copy in Memories.</small>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="timer-drop">
        <Icon name="drop" size={18} />1 drop for your plant
      </div>
      <button className="primary full" disabled={busy || working}>
        {busy ? 'Saving…' : 'Save session'}
      </button>
      {!done && (
        <button type="button" className="link full" disabled={busy || working} onClick={resume}>
          Resume session
        </button>
      )}
    </form>
  );
}

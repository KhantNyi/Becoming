'use client';
import { useState } from 'react';
import { type Tracker, type TimerConfig, onceDaily, status } from '../../lib/model';
import { timerConfig } from '../../lib/sessions';
import { useBecoming } from '../state';
import { Icon } from '../ui';

export function TimerSettings({ t }: { t: Tracker }) {
  const initial = timerConfig(t);
  const [mode, setMode] = useState(initial.mode);
  return (
    <>
      <label>
        Session timer
        <select
          name="timer"
          value={mode}
          onChange={(e) => setMode(e.target.value as TimerConfig['mode'])}
        >
          <option value="off">Off</option>
          <option value="stopwatch">Stopwatch</option>
          <option value="countdown">Countdown</option>
          <option value="focus">Focus with breaks</option>
        </select>
      </label>
      {(mode === 'countdown' || mode === 'focus') && (
        <label>
          {mode === 'focus' ? 'Focus minutes per round' : 'Minutes'}
          <input
            type="number"
            name="minutes"
            required
            min={1}
            max={1440}
            step={1}
            defaultValue={initial.minutes}
          />
        </label>
      )}
      {mode === 'focus' && (
        <p className="help">Each round is followed by a five-minute break. Only focus time counts.</p>
      )}
    </>
  );
}
export function Start({ t }: { t: Tracker }) {
  const { db, startTimer, busy, today } = useBecoming();
  const active = db.timer?.tracker === t.id;
  if (
    !active &&
    (t.paused ||
      db.timer ||
      timerConfig(t).mode === 'off' ||
      (onceDaily(t) && status(db, t, today).done))
  )
    return null;
  return (
    <button
      type="button"
      className="start-timer"
      aria-label={(active ? 'Open timer for ' : 'Start ') + t.name}
      disabled={busy}
      onClick={() => startTimer(t)}
    >
      <Icon name={active ? 'clock' : 'play'} size={16} />
      {active ? 'Timer' : 'Start'}
    </button>
  );
}

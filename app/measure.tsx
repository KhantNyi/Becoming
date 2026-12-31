'use client';
import { useState } from 'react';
import { type Tracker, type Period, formatAmount, goalGrowth, summary } from '../lib/model';
import { useBecoming } from './state';
import { GoalPicture } from './illustrations';

const options = [
  ['', 'One tap per log'],
  ['km', 'Distance · kilometres'],
  ['mi', 'Distance · miles'],
  ['min', 'Duration · minutes'],
  ['hr', 'Duration · hours'],
  ['custom', 'Quantity · choose a unit'],
];

export function MeasurementFields({ t, period }: { t: Tracker; period: Period }) {
  const original = t.unit || '';
  const [unit, setUnit] = useState(options.some(([key]) => key === original) ? original : 'custom');
  return (
    <>
      <label>
        Track by
        <select name="unit" value={unit} onChange={(event) => setUnit(event.target.value)}>
          {options.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {unit === 'custom' && (
        <label>
          Unit
          <input
            name="customUnit"
            required
            maxLength={20}
            pattern=".*\S.*"
            defaultValue={original}
            placeholder="Pages, glasses, sets…"
          />
        </label>
      )}
      {period !== 'any' && (
        <label id="target">
          {unit === 'custom' ? 'Quantity' : unit || 'Times'} per {period}
          <input
            key={unit}
            name="target"
            type="number"
            required
            min={unit ? '0.001' : '1'}
            max={unit ? 1000000000 : 9999}
            step={unit ? '0.001' : '1'}
            defaultValue={unit === original || unit === 'custom' ? t.target : unit === 'min' ? 30 : 1}
          />
        </label>
      )}
      {(unit || original) && (
        <p className="help">
          Each log waters your plant once. Targets count only entries in the selected unit. Earlier
          entries keep their original values.
        </p>
      )}
    </>
  );
}

export function AmountField({ unit, value }: { unit: string; value?: number }) {
  return (
    <label className="amount-field">
      Amount ({unit})
      <input
        required
        type="number"
        inputMode="decimal"
        min="0.001"
        max="1000000000"
        step="0.001"
        name="amount"
        defaultValue={value}
        placeholder="0"
      />
    </label>
  );
}

export function MeasureLog({ t, onSaved }: { t: Tracker; onSaved?: () => void }) {
  const { db, today, busy, log } = useBecoming();
  const recent = db.logs.find((l) => l.tracker === t.id && l.unit === t.unit)?.amount;
  return (
    <form
      className="measure"
      onSubmit={async (event) => {
        event.preventDefault();
        const f = new FormData(event.currentTarget);
        if (await log(t, new Date(), String(f.get('memo')).trim(), Number(f.get('amount'))))
          onSaved?.();
      }}
    >
      <div className="row">
        <GoalPicture t={t} stage={goalGrowth(db, t).stage} />
        <strong>{summary(db, t, today)}</strong>
      </div>
      <AmountField unit={t.unit!} value={recent} />
      {recent && (
        <small>
          Last time · {formatAmount(recent)} {t.unit}
        </small>
      )}
      <label>
        Note (optional)
        <input name="memo" maxLength={2000} placeholder="How did it go?" />
      </label>
      <button className="primary full" disabled={busy}>
        Save log
      </button>
    </form>
  );
}

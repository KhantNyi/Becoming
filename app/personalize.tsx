'use client';
import { useState } from 'react';
import { templates, tracker, type Data } from '../lib/model';
import { Illustration } from './illustrations';
import { useBecoming } from './state';

type Props = {
  data: Data;
  fresh?: boolean;
  busy: boolean;
  finish: (d: Data) => void;
  back: () => void;
};

export function Personalize({ data, fresh, busy, finish, back }: Props) {
  const [selected, toggle] = useState(fresh ? data.trackers.map((t) => t.icon) : ([] as number[]));
  const available = templates
    .map((_, i) => i)
    .filter((i) => i !== 4 && (fresh || !data.trackers.some((t) => t.icon === i)));
  return (
    <form
      className="personalize"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const choices = selected.map(tracker);
        finish({
          ...data,
          trackers: fresh ? choices : [...data.trackers, ...choices],
          prefs: {
            ...data.prefs,
            name: String(form.get('name')).trim(),
            intention: String(form.get('intention')).trim(),
          },
        });
      }}
    >
      <label>
        What should we call you?
        <input
          name="name"
          defaultValue={data.prefs.name}
          maxLength={32}
          autoComplete="given-name"
          placeholder="Your name (optional)"
        />
      </label>
      <label>
        What are you working towards?
        <input
          name="intention"
          maxLength={110}
          defaultValue={data.prefs.intention}
          placeholder="More energy for weekends outdoors"
        />
      </label>
      <small>Your own reminder will appear on Home.</small>
      {available.length > 0 && (
        <>
          <h3>{fresh ? 'Pick your first goals' : 'Add to your goals'}</h3>
          <p className="help">
            {fresh
              ? 'Pick as many or as few as you like. You can adjust each one later.'
              : 'Your current goals and history will stay as they are.'}
          </p>
          <div className="interest-grid">
            {available.map((i) => (
              <button
                type="button"
                key={i}
                aria-label={templates[i][0]}
                aria-pressed={selected.includes(i)}
                onClick={() =>
                  toggle(selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i])
                }
              >
                <Illustration stage={0} icon={i} />
                {templates[i][0]}
              </button>
            ))}
          </div>
        </>
      )}
      <button className="primary full" disabled={busy}>
        {fresh ? 'Open my dashboard' : 'Save preferences'}
      </button>
      <button type="button" className="link full" disabled={busy} onClick={back}>
        {fresh ? 'Back' : 'Cancel'}
      </button>
    </form>
  );
}

export function PersonalSettings() {
  const { db, busy, save, close, tell } = useBecoming();
  return (
    <Personalize
      data={db}
      busy={busy}
      back={close}
      finish={async (d) => {
        if (await save(d)) {
          close();
          tell('Dashboard updated');
        }
      }}
    />
  );
}

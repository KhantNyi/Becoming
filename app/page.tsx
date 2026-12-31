'use client';
import { useEffect, useState } from 'react';
import { thoughts, count, status, date } from '../lib/model';
import { useBecoming } from './state';
import { Add, Customize, History, Tile } from './trackers';
import { NoteEditor, NoteCard, useNote } from './notes/memory';
import { Icon, Heading } from './ui';

import { PinnedVision } from './vision/card';
import { PlantButton } from './tree';
function Hero() {
  const { db, today, modal } = useBecoming(),
    write = useNote();
  const n = Math.round((Date.parse(today) - Date.parse(db.firstDay)) / 86400000);
  const quote = thoughts[((n % thoughts.length) + thoughts.length) % thoughts.length];
  const existing = db.notes.find((n) => n.quote === quote);
  return (
    <section className="hero">
      <div className="message">
        <span>{db.prefs.name ? 'For ' + db.prefs.name : 'Today’s thought'}</span>
        <h1>{quote}</h1>
        {db.prefs.intention && <p className="intention">{db.prefs.intention}</p>}
      </div>
      <PlantButton hero />
      <button
        className={'bookmark ' + (existing ? 'filled' : '')}
        aria-label={existing ? 'Read saved thought' : 'Save thought to Memories'}
        onClick={() =>
          existing
            ? modal('Edit note', <NoteEditor item={existing} />)
            : write({ title: 'Today’s thought', body: quote, quote, photos: [] })
        }
      >
        <Icon name="save" size={23} />
      </button>
    </section>
  );
}
function Reminders() {
  const { db, today, save, log } = useBecoming();
  const now = () => new Date().toTimeString().slice(0, 5);
  const [clock, setClock] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setClock(now()), 15000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div id="reminders">
      {db.trackers
        .filter(
          (t) =>
            !t.paused &&
            t.reminder &&
            t.reminder <= clock &&
            t.dismissed !== today &&
            !status(db, t, today).done &&
            !count(db, t.id, today, today),
        )
        .map((t) => (
          <div className="reminder" key={t.id}>
            <Icon name="clock" />
            <b>{t.name}</b>
            <button className="link" onClick={() => log(t)}>
              Log
            </button>
            <button
              data-action="dismiss"
              aria-label="Dismiss today"
              onClick={() =>
                save({
                  ...db,
                  trackers: db.trackers.map((a) => (a === t ? { ...a, dismissed: today } : a)),
                })
              }
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        ))}
    </div>
  );
}
export default function Home() {
  const { db, modal, today, busy } = useBecoming(),
    write = useNote();
  const [draft, setDraft] = useState('');
  const recent = db.notes.find((n) => !n.vision);
  const active = db.trackers.filter((t) => t.pinned && !t.paused);
  return (
    <>
      <div className="dateline">
        {date(today).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
      </div>
      {db.prefs.thought && <Hero />}
      {!db.prefs.thought && <PlantButton />}
      {!db.prefs.thought && db.prefs.intention && <p className="intention">{db.prefs.intention}</p>}
      <PinnedVision />
      <Reminders />
      <Heading title="Quick log">
        <button className="link" onClick={() => modal('Edit Home', <Customize />)}>
          Edit
        </button>
        <Add />
      </Heading>
      <div className="grid">
        {active.length ? (
          active.map((t) => <Tile key={t.id} t={t} />)
        ) : (
          <p className="empty">Pick a tracker to pin here.</p>
        )}
      </div>
      <div className="lower">
        {db.prefs.recent && (
          <section className="panel">
            <Heading title="Recent activity">
              <button
                className="link"
                onClick={() => modal('Activity', <History logs={db.logs} compact />)}
              >
                View all
              </button>
            </Heading>
            <History logs={db.logs.slice(0, 3)} />
          </section>
        )}
        {db.prefs.notes && (
          <section className="panel">
            <Heading title="Memories">
              <button
                className="circle"
                aria-label="New memory"
                onClick={() => modal('New memory', <NoteEditor />)}
              >
                <Icon name="camera" />
              </button>
            </Heading>
            <form
              id="quick"
              onSubmit={async (e) => {
                e.preventDefault();
                if (draft.trim() && (await write({ title: '', body: draft.trim(), photos: [] })))
                  setDraft('');
              }}
            >
              <input
                aria-label="Quick note"
                placeholder="Jot a note…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={600}
                required
              />
              <button disabled={busy} aria-label="Save note">
                <Icon name="add" />
              </button>
            </form>
            {recent ? (
              <NoteCard item={recent} />
            ) : (
              <p className="empty">Save a photo or a thought for later.</p>
            )}
          </section>
        )}
      </div>
    </>
  );
}

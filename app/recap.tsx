'use client';
import { SessionSummary } from './sessions/stats';
import { useState } from 'react';
import {
  fmt,
  weeklyReview,
  gardenMemories,
  type highlights,
  logLabel,
  type Memory,
  goalGrowth,
} from '../lib/model';
import { useBecoming } from './state';
import { Icon } from './ui';
import { Illustration } from './illustrations';
import { NoteEditor, NoteCard } from './notes/memory';

export function Totals({ goals }: { goals: ReturnType<typeof highlights> }) {
  const { db } = useBecoming();
  return (
    <div className="recap-totals">
      {goals.map(({ tracker: t, count, measured }) => (
        <div key={t.id} className="recap-goal">
          <Illustration icon={t.icon} stage={goalGrowth(db, t).stage} />
          <div className="fill">
            <strong>{t.name}</strong>
            <small>{measured || logLabel(count)}</small>
          </div>
          {measured && <small>{logLabel(count)}</small>}
        </div>
      ))}
    </div>
  );
}

export function Memories({ notes }: { notes: Memory[] }) {
  const [limit, show] = useState(4);
  return (
    <>
      <div className="recap-memories">
        {notes.slice(0, limit).map((n) => (
          <NoteCard key={n.id} item={n} />
        ))}
      </div>
      {notes.length > limit && (
        <button className="link full" onClick={() => show(limit + 8)}>
          Show more memories
        </button>
      )}
    </>
  );
}

export function GardenMemories({ index }: { index: number }) {
  const { db, today } = useBecoming();
  const { from, to, days, goals, notes } = gardenMemories(db, index, today);
  return (
    <section className="album">
      <div className="album-head">
        <div>
          <h3>While this plant grew</h3>
          <small>
            {fmt(from, true)} – {fmt(to, true)}
          </small>
        </div>
        <small>
          {days} active {days === 1 ? 'day' : 'days'} · {notes.length}{' '}
          {notes.length === 1 ? 'memory' : 'memories'}
        </small>
      </div>
      <Totals goals={goals} />
      {notes.length ? (
        <Memories key={index} notes={notes} />
      ) : (
        <p className="help">No notes or photos from this period.</p>
      )}
    </section>
  );
}

export function Weekly() {
  const { db, today, modal } = useBecoming();
  const [offset, move] = useState(0);
  const review = weeklyReview(db, today, offset);
  const { from, to, logs, goals, days, notes, reflection } = review;
  const period = fmt(from, from.slice(0, 4) !== to.slice(0, 4)) + ' – ' + fmt(to, true);
  const [open, expand] = useState(false);
  function change(step: number) {
    move(offset + step);
    expand(false);
  }
  return (
    <section className="weekly panel">
      <div className="head">
        <div>
          <h3>{offset ? 'Week in review' : 'This week'}</h3>
          <small>{period}</small>
          {logs.some((l) => l.session) && <SessionSummary logs={logs} />}
        </div>
        <div className="row">
          <button className="circle" aria-label="Previous week" onClick={() => change(-1)}>
            <Icon name="back" size={16} />
          </button>
          <button
            className="circle"
            aria-label="Next week"
            disabled={!offset}
            onClick={() => change(1)}
          >
            <Icon name="arrow" size={16} />
          </button>
        </div>
      </div>
      <div className="weekly-content">
        <div aria-live="polite">
          <p>{review.insight}</p>
          <small>
            {logLabel(logs.length)} · {days} active {days === 1 ? 'day' : 'days'} · {notes.length}{' '}
            {notes.length === 1 ? 'memory' : 'memories'}
          </small>
        </div>
        <div className="row">
          <button
            className="primary"
            onClick={() =>
              modal(
                'Weekly reflection',
                <NoteEditor item={reflection} week={from} heading={'Week of ' + fmt(from, true)} />,
              )
            }
          >
            {reflection ? 'Read reflection' : 'Write a reflection'}
          </button>
          {(goals.length > 0 || notes.length > 0) && (
            <button className="link" aria-expanded={open} onClick={() => expand(!open)}>
              {open ? 'Less' : 'Details'}
              <Icon name={open ? 'up' : 'down'} size={15} />
            </button>
          )}
        </div>
      </div>
      {open && (
        <>
          <Totals goals={goals} />
          {notes.length > 0 && <Memories notes={notes} />}
        </>
      )}
    </section>
  );
}

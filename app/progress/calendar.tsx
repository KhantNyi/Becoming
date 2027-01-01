'use client';

import { useState } from 'react';
import { calendar, date, fmt, highlights, logLabel, monthStart } from '../../lib/model';
import { Memories, Totals } from '../recap';
import { useBecoming } from '../state';
import { History } from '../trackers';
import { Icon } from '../ui';
import './calendar.css';

export function ActivityCalendar() {
  const { db, today } = useBecoming();
  const [past, setPast] = useState('');
  const [selected, select] = useState('');
  const current = monthStart(today);
  const month = past || current;
  const { days, offset, active, logs } = calendar(db, null, month);
  const notes = db.notes.filter((n) => !n.vision && n.day.slice(0, 7) === month.slice(0, 7));
  const marked = new Set(notes.map((n) => n.day));
  const entries = selected ? logs.filter((l) => l.day === selected) : logs;
  const memories = selected ? notes.filter((n) => n.day === selected) : notes;
  const latest = db.logs[0]?.day;

  function move(target: string) {
    setPast(target === current ? '' : target);
    select('');
  }

  return (
    <section className="panel activity-month" aria-label="Activity calendar">
      <div>
        <div className="head">
          <h2>{date(month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
          <div className="row">
            {past && (
              <button className="link" onClick={() => move(current)}>
                Today
              </button>
            )}
            <button
              className="circle"
              aria-label="Previous month"
              onClick={() => move(monthStart(month, -1))}
            >
              <Icon name="back" size={16} />
            </button>
            <button
              className="circle"
              aria-label="Next month"
              disabled={!past}
              onClick={() => move(monthStart(month, 1))}
            >
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
        <div className="dates">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {days.map(({ key, count }, i) => (
            <button
              key={key}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={[
                'day',
                count ? 'hit' : '',
                count > 1 ? 'multi' : '',
                key === today ? 'today' : '',
              ].join(' ')}
              aria-label={
                fmt(key, true) + ', ' + logLabel(count) + (marked.has(key) ? ', with memories' : '')
              }
              aria-current={key === today ? 'date' : undefined}
              aria-pressed={key === selected}
              disabled={key > today}
              onClick={() => select(selected === key ? '' : key)}
            >
              {i + 1}
              {marked.has(key) && <i className="memory-dot" />}
            </button>
          ))}
        </div>
        <small className="activity-key">
          <span>
            <i className="day hit" />1 log
          </span>
          <span>
            <i className="day hit multi" />
            2+ logs
          </span>
          <span>
            <i className="memory-dot" />
            Memory
          </span>
        </small>
      </div>
      <div className="activity-detail">
        <div aria-live="polite">
          <div className="head">
            <h3>{selected ? fmt(selected, true) : 'All goals'}</h3>
            {selected && (
              <button className="link" onClick={() => select('')}>
                Full month
              </button>
            )}
          </div>
          <small>
            {!selected && (
              <>
                {active} active {active === 1 ? 'day' : 'days'} ·{' '}
              </>
            )}
            {logLabel(entries.length)} ·{' '}
            {memories.length === 1 ? '1 memory' : memories.length + ' memories'}
          </small>
        </div>
        {selected ? (
          <>
            {entries.length > 0 && <History key={selected} logs={entries} compact />}
            {memories.length > 0 && <Memories key={'notes-' + selected} notes={memories} />}
            {!entries.length && !memories.length && (
              <p className="help">Nothing recorded on this day.</p>
            )}
          </>
        ) : (
          <>
            {logs.length > 0 && <Totals goals={highlights(db, logs)} />}
            <p className="help">
              {logs.length || notes.length
                ? 'Select a day to see its logs and memories.'
                : 'No activity recorded this month.'}
            </p>
            {!logs.length && latest && latest < month && !past && (
              <button className="link" onClick={() => move(monthStart(latest))}>
                View last active month
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

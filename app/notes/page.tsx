'use client';
import { useState, useEffect } from 'react';
import { shift, date, fmt, type Memory } from '../../lib/model';
import { useBecoming } from '../state';
import { Art, Icon, Heading } from '../ui';
import { NoteCard, NoteEditor } from './memory';

export default function Notes() {
  const { db, today, modal } = useBecoming();
  const [filter, setFilter] = useState('all'),
    [search, setSearch] = useState('');
  useEffect(() => {
    setFilter('all');
    setSearch('');
  }, [db.notes]);
  const query = search.trim().toLowerCase();
  const groups = new Map<string, Memory[]>();
  for (const n of db.notes) {
    if (n.vision) continue;
    if (filter === 'photos' && !n.photos.length) continue;
    if (filter === 'today' && (n.day === today || n.day.slice(5) !== today.slice(5))) continue;
    if (![n.title, n.body, n.day, fmt(n.day, true)].join(' ').toLowerCase().includes(query)) continue;
    if (!groups.has(n.day)) groups.set(n.day, []);
    groups.get(n.day)!.push(n);
  }
  const add = () => modal('New memory', <NoteEditor />);
  return (
    <>
      <Heading title="Memories">
        <button className="primary" onClick={add}>
          <Icon name="add" size={18} />
          New note
        </button>
      </Heading>
      <div className="tools">
        <input
          type="search"
          id="search"
          placeholder="Search notes or dates"
          aria-label="Search notes"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="tabs">
          {[
            ['all', 'All'],
            ['photos', 'Photos'],
            ['today', 'On this day'],
          ].map(([key, label]) => (
            <button
              key={key}
              data-action="filter"
              data-id={key}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div id="timeline">
        {groups.size ? (
          [...groups].map(([key, notes]) => (
            <section key={key}>
              <h3>
                {key === today
                  ? 'Today'
                  : key === shift(today, -1)
                    ? 'Yesterday'
                    : date(key).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
              </h3>
              <div className="notes">
                {notes.map((n) => (
                  <NoteCard key={n.id} item={n} />
                ))}
              </div>
            </section>
          ))
        ) : (
          <div className="no-notes">
            <Art icon={7} />
            <h3>
              {query
                ? 'No matches'
                : filter === 'today'
                  ? 'No earlier memories from this day'
                  : filter === 'photos'
                    ? 'No photos yet'
                    : 'Save a moment'}
            </h3>
            <p>{query ? 'Try a different word or date.' : 'Add a photo, a few words, or both.'}</p>
            <button className="secondary" onClick={add}>
              <Icon name="camera" />
              New memory
            </button>
          </div>
        )}
      </div>
    </>
  );
}

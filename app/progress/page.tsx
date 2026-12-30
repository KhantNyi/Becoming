'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useBecoming } from '../state';
import { Art, Heading } from '../ui';
import { History, Add } from '../trackers';
import { Graph } from '../graph';
import { TreeButton } from '../tree';
export default function Progress() {
  const { db } = useBecoming(),
    router = useRouter();
  const [id, choose] = useState('');
  const t = db.trackers.find((a) => a.id === id) || db.trackers[0];
  if (!t)
    return (
      <Heading title="Progress">
        <Add />
      </Heading>
    );
  return (
    <>
      <Heading title="Progress" />
      <select id="stats" aria-label="Tracker" value={t.id} onChange={(e) => choose(e.target.value)}>
        {db.trackers.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <div className="lower">
        <Graph tracker={t} stat />
        <section className="panel">
          <Heading title="Recent logs">
            <button className="link" onClick={() => router.push('/tracker/' + t.id)}>
              History
            </button>
          </Heading>
          <History logs={db.logs.filter((l) => l.tracker === t.id).slice(0, 4)} />
        </section>
      </div>
      <section className="panel">
        <div className="entry">
          <Art icon={4} />
          <div className="fill">
            <strong>My tree</strong>
            <small>
              Watered on {db.water.length} {db.water.length === 1 ? 'day' : 'days'}
            </small>
          </div>
          <TreeButton />
        </div>
      </section>
    </>
  );
}

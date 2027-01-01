'use client';
import { SessionStats } from '../sessions/stats';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useBecoming } from '../state';
import { Heading } from '../ui';
import { History, Add } from '../trackers';
import { Weekly } from '../recap';
import { ActivityCalendar } from './calendar';
import { Graph } from '../graph';
import { PlantButton, GardenButton } from '../tree';
export default function Progress() {
  const { db } = useBecoming(),
    router = useRouter();
  const [id, choose] = useState('');
  const t =
    db.trackers.find((a) => a.id === id) ||
    db.trackers.find((a) => a.id === db.logs[0]?.tracker) ||
    db.trackers[0];
  if (!t)
    return (
      <>
        <Heading title="Progress">
          <GardenButton />
          <Add />
        </Heading>
        <ActivityCalendar />
        <Weekly />
        <PlantButton />
      </>
    );
  return (
    <>
      <Heading title="Progress">
        <GardenButton />
      </Heading>
      <ActivityCalendar />
      <Weekly />
      <SessionStats />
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
      <PlantButton />
    </>
  );
}

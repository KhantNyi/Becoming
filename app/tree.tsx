'use client';
import { useState } from 'react';
import { useBecoming } from './state';
import { Icon, Art } from './ui';
import { Plant } from './illustrations';
import { plantGrowth, plantNames, logLabel, fmt } from '../lib/model';

export function Watering({
  stage,
  active,
  can = false,
}: {
  stage: number;
  active: boolean;
  can?: boolean;
}) {
  return (
    <span className={'potted' + (active ? ' pouring' : '')} aria-hidden>
      <Plant stage={stage} />
      {active && can && <Art icon={5} />}
      {active && (
        <span className="shower">
          <i />
          <i />
          <i />
        </span>
      )}
    </span>
  );
}

export function PlantButton({ hero = false }: { hero?: boolean }) {
  const { db, modal, watered } = useBecoming();
  const { stage, total } = plantGrowth(db);
  const drops = total + (total === 1 ? ' drop' : ' drops');
  return (
    <button
      type="button"
      className={hero ? 'hero-plant' : 'plant-banner panel'}
      aria-label={'My plant, ' + drops}
      data-drops={total}
      onClick={() => modal('My plant', <PlantDetail />)}
    >
      <Watering stage={stage} can={hero} active={!!watered} key={watered} />
      {hero ? (
        <span className="drop-label">
          <Icon name="drop" size={15} />
          {drops}
        </span>
      ) : (
        <>
          <span className="fill">
            <strong>My Monstera</strong>
            <small>
              {drops} · {plantNames[stage]}
            </small>
          </span>
          <Icon name="arrow" size={18} />
        </>
      )}
    </button>
  );
}

function PlantDetail() {
  const { db } = useBecoming();
  const growth = plantGrowth(db);
  const [selected, preview] = useState(growth.stage);
  const dates = [...db.water, ...db.logs.map((l) => l.day)].sort();
  const reached = dates[growth.steps[selected] - 1];
  const totals = new Map<string, number>();
  for (const log of db.logs) totals.set(log.tracker, (totals.get(log.tracker) ?? 0) + 1);
  return (
    <div className="plant-detail">
      <Plant stage={selected} />
      <h2>{plantNames[selected]}</h2>
      <p className="help">
        {selected === growth.stage
          ? 'Current stage'
          : reached
            ? 'Reached ' + fmt(reached, true)
            : selected > growth.stage
              ? 'Preview'
              : 'Starting stage'}
      </p>
      <div className="plant-stages" role="group" aria-label="Plant stages">
        {growth.steps.map((drops, i) => (
          <button
            key={i}
            aria-label={plantNames[i] + ' at ' + drops + ' drops'}
            aria-pressed={selected === i}
            className={i <= growth.stage ? 'reached' : ''}
            onClick={() => preview(i)}
          >
            {drops}
          </button>
        ))}
      </div>
      <p className="plant-summary">
        <Icon name="drop" size={18} />
        {growth.total} {growth.total === 1 ? 'drop' : 'drops'}
        {growth.next ? ' · ' + growth.remaining + ' to the next stage' : ''}
      </p>
      <p className="help">
        Every goal log waters your Monstera once. Take a break whenever you like. It won’t wilt.
      </p>
      {growth.total > 0 && (
        <section>
          <h3>Where the water came from</h3>
          {db.trackers.map(
            (t) =>
              totals.has(t.id) && (
                <div key={t.id} className="entry">
                  <span className="fill">{t.name}</span>
                  <small>{logLabel(totals.get(t.id)!)}</small>
                </div>
              ),
          )}
          {db.water.length > 0 && (
            <div className="entry">
              <span className="fill">Earlier manual watering</span>
              <small>{db.water.length}</small>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

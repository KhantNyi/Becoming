'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { fmt, shift, plantGrowth, plants, logLabel } from '../../../lib/model';
import { Plant } from '../../illustrations';
import { useBecoming } from '../../state';
import { PlantDetail, PlantPicker } from '../../tree';
import { Heading, Icon } from '../../ui';
import { GardenMemories } from '../../recap';
import { History } from '../../trackers';

export default function GardenPage() {
  const { db } = useBecoming();
  const router = useRouter();
  // New species and guest scenarios always open on the current plant.
  return (
    <>
      <Heading title="My garden">
        <button className="secondary" onClick={() => router.push('/progress')}>
          <Icon name="back" size={16} />
          Progress
        </button>
      </Heading>
      <Garden key={db.garden.map((g) => g.species).join('/')} />
    </>
  );
}

function Garden() {
  const { db, modal, today } = useBecoming();
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  function inspect(index: number) {
    select(index);
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({
        block: 'nearest',
        behavior:
          db.prefs.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'smooth'
            : 'instant',
      }),
    );
  }
  const current = db.garden.length - 1;
  const [selected, select] = useState(current);
  const [page, setPage] = useState(0);
  const active = plantGrowth(db);
  const growth = selected === current ? active : plantGrowth(db, selected);
  const { species, stage, mature, logs, total, target } = growth;
  const record = db.garden[selected];
  const end = mature && record.completed ? record.completed : today;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shift(end, i - 6);
    return { date, count: logs.filter((l) => l.day === date).length };
  });
  const max = Math.max(1, ...days.map((d) => d.count));
  const pages = Math.ceil(db.garden.length / 4);
  const last = current - page * 4;
  const first = Math.max(0, last - 3);
  function changePage(offset: number) {
    setPage(page + offset);
    select(current - (page + offset) * 4);
  }
  function detail(i: number) {
    modal(species, <PlantDetail index={selected} initialStage={i} />);
  }
  return (
    <section className="garden" aria-label="Plant collection">
      {pages > 1 && (
        <div className="shelf-pages">
          <button
            className="circle"
            aria-label="Older plants"
            disabled={page === pages - 1}
            onClick={() => changePage(1)}
          >
            <Icon name="back" />
          </button>
          <span>
            {first + 1}–{last + 1} of {db.garden.length}
          </span>
          <button
            className="circle"
            aria-label="Newer plants"
            disabled={!page}
            onClick={() => changePage(-1)}
          >
            <Icon name="arrow" />
          </button>
        </div>
      )}
      <div className="shelf" role="group" aria-label="Select a plant">
        {db.garden.slice(first, last + 1).map((plant, i) => {
          const index = first + i;
          const isActive = index === current;
          const subtitle =
            isActive && !active.mature
              ? active.total + ' of ' + active.target + ' drops'
              : plant.completed
                ? fmt(plant.completed, true)
                : 'Fully grown';
          return (
            <button
              key={index}
              className="specimen"
              aria-pressed={selected === index}
              onClick={() => inspect(index)}
            >
              <span className="pot">
                <Plant species={plant.species} stage={isActive ? active.stage : 5} />
              </span>
              <strong>{plant.species}</strong>
              <small>{subtitle}</small>
            </button>
          );
        })}
      </div>
      <section ref={panel} key={selected} className="botanical-card" aria-label={species + ' details'}>
        <div className="plant-status">
          <h2>{species}</h2>
          <small>
            {mature ? 'Fully grown · ' + total + ' drops' : target - total + ' drops to maturity'}
          </small>
          {selected !== current ? (
            <button className="secondary" onClick={() => detail(stage)}>
              Growth details
            </button>
          ) : mature ? (
            <button className="primary" onClick={() => modal('Grow a new plant', <PlantPicker />)}>
              <Icon name="sprout" size={18} />
              Grow a new plant
            </button>
          ) : (
            <button className="primary" onClick={() => router.push('/')}>
              <Icon name="drop" size={18} />
              Log a goal
            </button>
          )}
        </div>
        <div className="plant-journey">
          <div className="growth-strip" role="group" aria-label="Growth stages">
            {growth.steps.map((amount, i) => (
              <button
                key={amount}
                aria-current={i === stage ? 'step' : undefined}
                className={i > stage ? 'future' : ''}
                aria-label={plants[species][i] + ' at ' + amount + ' drops'}
                title={plants[species][i] + ' · ' + amount + ' drops'}
                onClick={() => detail(i)}
              >
                <Plant species={species} stage={i} />
              </button>
            ))}
          </div>
          <small>
            {plants[species][stage]} · Stage {stage + 1} of {growth.steps.length}
          </small>
        </div>
        <div className="plant-activity">
          <h3 title={fmt(days[0].date) + ' – ' + fmt(end, true)}>Weekly activity</h3>
          <div
            className="garden-bars"
            role="img"
            aria-label={days.map((d) => fmt(d.date) + ' ' + logLabel(d.count)).join(', ')}
          >
            {days.map(({ date, count }) => (
              <i
                key={date}
                title={fmt(date) + ' · ' + logLabel(count)}
                style={{ height: count ? (count * 100) / max + '%' : '3px' }}
              />
            ))}
          </div>
          <button
            className="link"
            onClick={() =>
              modal(
                species + ' history',
                logs.length ? (
                  <History logs={logs} compact />
                ) : (
                  <p className="help">No goal logs for this plant yet.</p>
                ),
              )
            }
          >
            View history <Icon name="arrow" size={16} />
          </button>
        </div>
      </section>
      {mature && <GardenMemories key={'album-' + selected} index={selected} />}
    </section>
  );
}

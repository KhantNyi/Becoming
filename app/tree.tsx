'use client';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { useBecoming } from './state';
import { Icon, Art } from './ui';
import { Plant } from './illustrations';
import { plantGrowth, plants, nextPlant, type Species, logLabel, fmt } from '../lib/model';

export function Watering({
  stage,
  species,
  active,
  can = false,
}: {
  stage: number;
  species: Species;
  active: boolean;
  can?: boolean;
}) {
  return (
    <span className={'potted' + (active ? ' pouring' : '')} aria-hidden>
      <Plant stage={stage} species={species} />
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

export function useGarden() {
  const { close } = useBecoming();
  const router = useRouter();
  const path = usePathname();
  return () => {
    close();
    if (path !== '/progress/garden') router.push('/progress/garden');
  };
}
export function PlantButton({ hero = false }: { hero?: boolean }) {
  const visit = useGarden();
  const { db, modal, watered } = useBecoming();
  const { stage, total, species, mature } = plantGrowth(db);
  const drops = total + (total === 1 ? ' drop' : ' drops');
  return (
    <button
      type="button"
      className={hero ? 'hero-plant' : 'plant-banner panel'}
      aria-label={(mature ? 'My garden, ' : 'My plant, ') + species + ', ' + drops}
      data-drops={total}
      onClick={() => (mature ? visit() : modal('My plant', <PlantDetail />))}
    >
      <Watering species={species} stage={stage} can={hero} active={!!watered} key={watered} />
      {hero ? (
        <span className="drop-label">
          <Icon name="drop" size={15} />
          {mature ? 'My garden' : drops}
        </span>
      ) : (
        <>
          <span className="fill">
            <strong>{species}</strong>
            <small>
              {drops} · {plants[species][stage]}
            </small>
          </span>
          <Icon name="arrow" size={18} />
        </>
      )}
    </button>
  );
}

export function PlantDetail({ index, initialStage }: { index?: number; initialStage?: number }) {
  const { db } = useBecoming();
  const visit = useGarden();
  const onShelf = usePathname() === '/progress/garden';
  const growth = plantGrowth(db, index);
  const [selected, preview] = useState(initialStage ?? growth.stage);
  const { species, logs, credits, target } = growth;
  const plantNames = plants[species];
  const manual = (index ?? db.garden.length - 1) === 0 ? db.water : [];
  const dates = [...manual, ...logs.map((l) => l.day)].sort();
  const reached = dates[growth.steps[selected] - (credits - manual.length) - 1];
  const totals = new Map<string, number>();
  for (const log of logs) totals.set(log.tracker, (totals.get(log.tracker) ?? 0) + 1);
  return (
    <div className="plant-detail">
      <Plant species={species} stage={selected} />
      <span className="plant-kicker">
        {species} · Stage {selected + 1} of 6
      </span>
      <h2>{plantNames[selected]}</h2>
      <p className="help">
        {selected === growth.stage
          ? 'Current stage'
          : reached
            ? 'Reached ' + fmt(reached, true)
            : selected > growth.stage
              ? 'Preview'
              : selected === 0
                ? 'Starting stage'
                : 'Reached'}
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
        Each log adds one drop.{' '}
        {target === 270
          ? 'At three logs a day, your plant will reach 270 drops in about three months.'
          : 'Your original Monstera is fully grown at 100 drops.'}{' '}
        Take breaks whenever you like.
      </p>
      {!onShelf && (
        <button className="secondary full" onClick={visit}>
          My garden <Icon name="arrow" size={16} />
        </button>
      )}
      {(logs.length > 0 || credits > 0) && (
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
          {credits > 0 && (
            <div className="entry">
              <span className="fill">
                {(index ?? db.garden.length - 1) === 0 ? 'Earlier manual watering' : 'Carried forward'}
              </span>
              <small>{credits}</small>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function Milestone({
  goal,
  unlocked,
  undo,
}: {
  goal?: string;
  unlocked?: string;
  undo: () => void;
}) {
  const { db, close, busy, email } = useBecoming();
  const visit = useGarden();
  const [replay, setReplay] = useState(0);
  const { species, stage, total, mature, remaining } = plantGrowth(db);
  return (
    <section className="milestone">
      <div className="bloom" key={replay}>
        <Plant species={species} stage={stage} />
        <span className="glints" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </div>
      <div role="status">
        <div className="plant-kicker">
          {species} · Stage {stage + 1} of 6
        </div>
        <h2>{mature ? 'Your plant joined the garden!' : plants[species][stage] + '!'}</h2>
        <p>
          {goal ? goal + ' brought you to ' : 'Guest preview · '}
          <strong>{total} drops</strong>.
        </p>
        {unlocked && <p>Goal illustration unlocked · {unlocked}</p>}
        <p className="help">
          {mature
            ? 'Choose what to grow next whenever you’re ready.'
            : remaining + ' more drops until ' + plants[species][stage + 1].toLowerCase() + '.'}
        </p>
      </div>
      <button className="primary full" disabled={busy} onClick={() => (mature ? visit() : close())}>
        {mature ? 'Visit my garden' : 'Continue'}
      </button>
      <div className="milestone-actions">
        {!email && (
          <button className="link" disabled={busy} onClick={() => setReplay((n) => n + 1)}>
            Replay
          </button>
        )}
        <button className="link" disabled={busy} onClick={undo}>
          {goal ? 'Undo log' : 'Undo preview'}
        </button>
      </div>
    </section>
  );
}
export function GardenButton() {
  const visit = useGarden();
  return (
    <button className="secondary" onClick={visit}>
      <Icon name="sprout" size={18} /> My garden
    </button>
  );
}
export function PlantPicker() {
  const { db, save, busy, modal, close, tell } = useBecoming();
  const { species, target, total } = plantGrowth(db);
  const [choice, choose] = useState<Species>();
  async function start() {
    if (!choice) return;
    const next = nextPlant(db, choice);
    if (next && (await save(next))) {
      const grown = plantGrowth(next);
      if (grown.stage > 0) {
        modal(
          grown.mature ? 'Fully grown' : 'New growth',
          <section className="milestone">
            <div className="bloom">
              <Plant species={choice} stage={grown.stage} />
            </div>
            <h2>{plants[choice][grown.stage]}</h2>
            <p>
              Your {grown.total} saved drops watered your {choice}.
            </p>
            <button className="primary full" onClick={close}>
              My garden
            </button>
          </section>,
        );
      } else {
        close();
        tell(choice + ' planted');
      }
    }
  }
  return (
    <div className="plant-picker">
      <p className="help">
        {total > target
          ? total - target + ' extra drops will go to your new plant.'
          : 'Your ' + species + ' will stay here in the garden.'}
      </p>
      <div className="seed-options">
        {(Object.keys(plants) as Species[])
          .filter((s) => s !== species)
          .map((s) => (
            <button disabled={busy} key={s} aria-pressed={choice === s} onClick={() => choose(s)}>
              <Plant species={s} stage={5} />
              {s}
            </button>
          ))}
      </div>
      <button disabled={!choice || busy} className="primary full" onClick={start}>
        {choice ? 'Plant ' + choice : 'Choose a plant'}
      </button>
    </div>
  );
}

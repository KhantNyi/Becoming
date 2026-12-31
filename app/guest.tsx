'use client';

import { useState } from 'react';
import { sampleGrowth, speciesList } from '../lib/guest';
import { plantGrowth, plants, plantSteps } from '../lib/model';
import { Plant } from './illustrations';
import { useBecoming } from './state';
import { useGarden, Milestone } from './tree';
import { Icon } from './ui';

export function GuestBar({ exit }: { exit: () => void }) {
  const { modal } = useBecoming();
  return (
    <aside className="guest-bar">
      <div className="fill">
        <strong>Guest mode</strong>
        <small>Clears on exit or refresh</small>
      </div>
      <button className="secondary" onClick={() => modal('Preview growth', <GrowthPreview />)}>
        Preview growth
      </button>
      <button className="link" aria-label="Exit guest mode" onClick={exit}>
        Exit
      </button>
    </aside>
  );
}

function GrowthPreview() {
  const { db, save, modal, close, busy, tell } = useBecoming();
  const visit = useGarden();
  const [species, select] = useState(plantGrowth(db).species);
  const [stage, setStage] = useState(plantSteps.length - 1);
  const drops = plantSteps[stage];
  const finished = stage === plantSteps.length - 1;

  async function preview(mode: 'play' | 'before' | 'garden' | 'reset') {
    const full = mode === 'garden';
    const amount = full
      ? plantSteps[plantSteps.length - 1]
      : mode === 'before'
        ? drops - 1
        : mode === 'reset'
          ? 0
          : drops;
    if (!(await save(sampleGrowth(db, species, amount, full)))) return;
    if (full) visit();
    else if (mode === 'play') {
      modal(
        finished ? 'Fully grown' : 'New growth',
        <Milestone
          undo={async () => {
            if (await save(db)) close();
          }}
        />,
      );
    } else {
      close();
      tell(mode === 'before' ? 'Log any goal to see the next stage' : species + ' reset to a seedling');
    }
  }

  return (
    <div className="guest-tools">
      <div className="guest-species" role="group" aria-label="Choose a plant">
        {speciesList.map((name) => (
          <button key={name} aria-pressed={name === species} onClick={() => select(name)}>
            <Plant species={name} stage={5} />
            {name}
          </button>
        ))}
      </div>
      <h3>{plants[species][stage]}</h3>
      <div className="guest-stages" role="group" aria-label="Choose a stage">
        {plantSteps.map((amount, i) => (
          <button
            key={i}
            aria-label={'Stage ' + (i + 1) + ', ' + amount + ' drops'}
            aria-pressed={stage === i}
            onClick={() => setStage(i)}
          >
            <Plant species={species} stage={i} />
            {amount}
          </button>
        ))}
      </div>
      <small>
        Stage {stage + 1} of 6 · {drops} drops
      </small>
      <button className="primary full" disabled={busy} onClick={() => preview(stage ? 'play' : 'reset')}>
        {stage ? 'Play growth animation' : 'Start at zero drops'}
      </button>
      {stage > 0 && (
        <button className="secondary full" disabled={busy} onClick={() => preview('before')}>
          Set one drop before this stage
        </button>
      )}
      <button className="link full" disabled={busy} onClick={() => preview('garden')}>
        See the full garden <Icon name="arrow" size={16} />
      </button>
      <p className="help">
        Previews replace guest logs and plants. Your guest goals and notes stay here.
      </p>
    </div>
  );
}

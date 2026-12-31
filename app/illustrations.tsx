import { useBecoming } from './state';
import { type Tracker, type Species, illustrations } from '../lib/model';

// Each goal occupies one row of four frames. Image positions are percentages
// of the space remaining after a single frame, so they work at all sizes.
const sprites: [string, number][] = [
  ['essentials', 0],
  ['rituals', 0],
  ['essentials', 2],
  ['strength', 0],
  ['extra', 1],
  ['monstera', 0],
  ['rituals', 2],
  ['rituals', 1],
  ['extra', 0],
  ['balance', 1],
  ['balance', 2],
  ['craft', 0],
  ['craft', 2],
  ['balance', 0],
  ['craft', 1],
  ['extra', 2],
  ['run', 0],
  ['routines', 0],
  ['routines', 1],
  ['routines', 2],
  ['routines', 3],
];
export function Plant({ stage, species = 'Monstera' }: { stage: number; species?: Species }) {
  if (species !== 'Monstera') {
    const pine = species === 'Pine bonsai';
    const row = (species === 'Pink orchid' ? 2 : 0) + Math.floor(stage / 3);
    return (
      <span
        className="plant-art"
        data-species={species}
        data-stage={stage}
        aria-hidden="true"
        style={{
          backgroundImage: pine ? 'url(/assets/growth/bonsai.webp)' : 'url(/assets/growth/garden.webp)',
          backgroundSize: pine ? '300% 200%' : '300% 400%',
          backgroundPosition: (stage % 3) * 50 + '% ' + (row * 100) / (pine ? 1 : 3) + '%',
        }}
      />
    );
  }
  // Tighter framing for the young plant. Keep each crown inside its own row.
  const width = [304, 364, 420, 452, 480, 506][stage];
  const x = [272, 763, 1260, 273, 766, 1276][stage] - width / 2;
  const y = [184, 107, 52, 549, 519, 484][stage];
  return (
    <span
      className="plant-art"
      data-species={species}
      data-stage={stage}
      aria-hidden="true"
      style={{
        backgroundSize: (1536 / width) * 100 + '% ' + (1024 / width) * 100 + '%',
        backgroundPosition: (x / (1536 - width)) * 100 + '% ' + (y / (1024 - width)) * 100 + '%',
      }}
    />
  );
}
export function Illustration({
  icon,
  stage = 0,
  active = false,
}: {
  icon: number;
  stage?: number;
  active?: boolean;
}) {
  const [sheet, row] = sprites[icon] ?? sprites[4];
  return (
    <span
      className={'illustration' + (active ? ' celebrating' : '')}
      data-icon={icon}
      data-stage={stage}
      aria-hidden="true"
    >
      {sheet === 'monstera' ? (
        <Plant stage={[0, 2, 3, 5][stage]} />
      ) : sheet === 'routines' ? (
        <span
          className="frame routine"
          style={{ backgroundPosition: (stage * 100) / 3 + '% ' + (row * 100) / 3 + '%' }}
        />
      ) : sheet === 'run' ? (
        <span
          className="frame runner"
          style={{ backgroundPosition: (stage % 2) * 100 + '% ' + Math.floor(stage / 2) * 100 + '%' }}
        />
      ) : sheet === 'strength' ? (
        <span
          className="frame athlete"
          style={{ backgroundPosition: [4.2, 34, 65.1, 96][stage] + '% center' }}
        />
      ) : (
        <span
          className="frame"
          style={{
            backgroundImage: 'url(/assets/growth/' + sheet + '.webp)',
            // The book and aquarium frames sit slightly left of the nominal grid.
            backgroundSize: sheet === 'rituals' && stage === 3 ? '380% 300%' : undefined,
            backgroundPosition:
              (sheet === 'rituals' ? [0, 32.8, 65, 100][stage] : (stage * 100) / 3) +
              '% ' +
              row * 50 +
              '%',
          }}
        />
      )}
      {active && (
        <span className="glints">
          <i />
          <i />
          <i />
        </span>
      )}
      {active && icon === 0 && (
        <svg className="tidy" viewBox="0 0 100 100">
          <g className="dust" fill="#885624">
            <circle cx="28" cy="70" r="1.2" />
            <circle cx="38" cy="73" r="1.6" />
            <circle cx="43" cy="77" r="1" />
          </g>
          <g className="broom">
            <path d="M25 67L42 29" stroke="#af6a36" strokeWidth="2.6" strokeLinecap="round" />
            <path fill="#eaa449" d="M22 59l13 6-3 11-22-9z" />
            <path stroke="#ffda96" strokeWidth="1.6" d="M23 63l-7 6m10-5-5 7m8-6-3 8" />
            <path stroke="#338b84" strokeWidth="4" strokeLinecap="round" d="M21 59l14 6" />
          </g>
        </svg>
      )}
    </span>
  );
}
export function GoalPicture({ t, stage }: { t: Tracker; stage: number }) {
  const { watered, activeGoal } = useBecoming();
  const id = t.id === activeGoal ? watered : undefined;
  return <Illustration key={id ?? 'idle'} icon={t.icon} stage={stage} active={!!id} />;
}
export function IllustrationPicker({
  selected,
  onChange,
}: {
  selected: number;
  onChange: (icon: number) => void;
}) {
  return (
    <fieldset className="visual-picker">
      <legend>Illustration · {illustrations[selected][0]}</legend>
      <div className="choices">
        {illustrations.map(([label], i) => (
          <label key={i} title={label}>
            <input
              type="radio"
              name="icon"
              value={i}
              aria-label={label}
              checked={i === selected}
              onChange={() => onChange(i)}
            />
            <Illustration icon={i} stage={1} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

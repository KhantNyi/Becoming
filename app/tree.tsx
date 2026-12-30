'use client';
import { useBecoming } from './state';
import { Icon, Art } from './ui';
export function TreeButton({ hero = false }: { hero?: boolean }) {
  const { db, today, save, modal, tell, play } = useBecoming(),
    wet = db.water.includes(today);
  async function water() {
    if (wet)
      return modal(
        'My tree',
        <div className="tree-detail">
          <Art icon={4} />
          <h2>
            Watered on {db.water.length} {db.water.length === 1 ? 'day' : 'days'}
          </h2>
          <p>Watered today</p>
        </div>,
      );
    if (await save({ ...db, water: [...db.water, today] })) {
      if (hero) document.querySelector('.garden')?.classList.add('watering');
      else play(4);
      tell('Tree watered');
    }
  }
  return (
    <button className={hero ? 'water' : 'secondary'} onClick={water}>
      <Icon name={wet ? 'check' : 'drop'} size={19} />
      {wet ? 'Watered' : 'Water tree'}
    </button>
  );
}

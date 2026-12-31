'use client';
import { useState } from 'react';
import { board } from '../../lib/model';
import { useBecoming } from '../state';
import { Heading, Icon } from '../ui';
import { VisionCard, VisionEditor } from './card';

export default function VisionBoard() {
  const { db, busy, modal, save, tell } = useBecoming();
  const [order, arrange] = useState<string[]>();
  const [selected, select] = useState<string>();
  const items = board(db);
  const byId = new Map(items.map((v) => [v.id, v]));
  const add = () => modal('Add vision', <VisionEditor />);
  function reset() {
    select(undefined);
    arrange(undefined);
  }
  function swap(id: string) {
    if (!order || busy) return;
    if (!selected) {
      select(id);
      return;
    }
    const next = order.map((key) => (key === id ? selected : key === selected ? id : key));
    arrange(next);
    select(undefined);
  }
  async function finish() {
    if (order && (await save({ ...db, prefs: { ...db.prefs, visionOrder: order } }))) {
      reset();
      tell('Board arranged');
    }
  }
  return (
    <section className="vision">
      <Heading title="Vision board">
        {order ? (
          <>
            <button className="link" disabled={busy} onClick={reset}>
              Cancel
            </button>
            <button className="primary" disabled={busy} onClick={finish}>
              Done
            </button>
          </>
        ) : (
          <>
            {items.length > 1 && (
              <button
                className="circle"
                aria-label="Arrange board"
                title="Arrange board"
                onClick={() => arrange(items.map((n) => n.id))}
              >
                <Icon name="arrange" size={18} />
              </button>
            )}
            <button className="primary" onClick={add}>
              <Icon name="add" />
              Add
            </button>
          </>
        )}
      </Heading>
      {order && (
        <p className="help" role="status">
          {selected ? 'Choose another card to swap places.' : 'Pick two cards to swap their positions.'}
        </p>
      )}
      {items.length ? (
        <div className="vision-grid">
          {(order ?? items.map((n) => n.id)).map((id) => {
            const item = byId.get(id);
            return (
              item && (
                <VisionCard
                  key={id}
                  item={item}
                  selected={id === selected}
                  choose={order ? () => swap(id) : undefined}
                />
              )
            );
          })}
        </div>
      ) : (
        <div className="vision-empty">
          <div aria-hidden>
            <span />
            <span />
            <span>
              <Icon name="Vision" size={38} />
            </span>
          </div>
          <h3>What do you picture?</h3>
          <p>
            A place to go, a skill to learn, or a moment you want more of. Start with a photo or a few
            words.
          </p>
          <button className="primary" onClick={add}>
            <Icon name="add" />
            Add your first vision
          </button>
        </div>
      )}
    </section>
  );
}

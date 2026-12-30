'use client';
import { useRouter } from 'next/navigation';
import { status, summary, schedule } from '../../lib/model';
import { useBecoming } from '../state';
import { Add, Pause, Editor } from '../trackers';
import { Heading, Art, Icon } from '../ui';
export default function Goals() {
  const { db, modal, log, today } = useBecoming(),
    router = useRouter();
  return (
    <>
      <Heading title="Goals">
        <Add />
      </Heading>
      {[false, true].map((paused) => {
        const group = db.trackers.filter((t) => t.paused === paused);
        if (!group.length) return null;
        return (
          <section key={String(paused)} className="panel">
            {paused && <h3>Paused</h3>}
            {group.map((t) => {
              const open = () => router.push('/tracker/' + t.id);
              const done = status(db, t, today).done;
              return (
                <div key={t.id} className="entry goal">
                  <button className="fill row" onClick={open}>
                    <Art icon={t.icon} />
                    <span>
                      <strong>{t.name}</strong>
                      <small>{[...new Set([schedule(t), summary(db, t, today)])].join(' · ')}</small>
                    </span>
                  </button>
                  <button
                    className="muted"
                    aria-label={'Edit ' + t.name}
                    data-action="edit"
                    onClick={() => modal('Edit tracker', <Editor t={t} />)}
                  >
                    <Icon name="pencil" size={18} />
                  </button>
                  {paused ? (
                    <Pause t={t} />
                  ) : (
                    <button
                      className={done ? 'secondary' : 'primary'}
                      onClick={() => (done ? open() : log(t))}
                    >
                      <Icon name={done ? 'check' : 'add'} size={18} />
                      {done ? 'Done' : 'Log'}
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}

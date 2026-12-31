'use client';
import { useRouter } from 'next/navigation';
import { status, summary, schedule, goalGrowth, logLabel } from '../../lib/model';
import { useBecoming } from '../state';
import { Add, Pause, Editor } from '../trackers';
import { Heading, Icon } from '../ui';
import { GoalPicture } from '../illustrations';

export default function Goals() {
  const { db, modal, log, today, busy } = useBecoming(),
    router = useRouter();
  return (
    <>
      <Heading title="My goals">
        <Add />
      </Heading>
      {!db.trackers.length && <p className="empty">Add a goal to see its illustration grow here.</p>}
      {[false, true].map((paused) => {
        const group = db.trackers.filter((t) => t.paused === paused);
        if (!group.length) return null;
        return (
          <section key={String(paused)}>
            {paused && <h3>Paused</h3>}
            <div className="goal-gallery">
              {group.map((t) => {
                const open = () => router.push('/tracker/' + t.id);
                const done = status(db, t, today).done;
                const growth = goalGrowth(db, t);
                return (
                  <article className="goal-card" key={t.id}>
                    <button
                      data-action="detail"
                      aria-label={'View ' + t.name + ' history'}
                      className="goal-open"
                      onClick={open}
                    >
                      <GoalPicture t={t} stage={growth.stage} />
                      <strong>{t.name}</strong>
                      <small>
                        {logLabel(growth.total)} · {paused ? 'Paused' : schedule(t)}
                      </small>
                    </button>
                    <div className="goal-actions">
                      <button
                        className="muted"
                        data-action="edit"
                        aria-label={'Edit ' + t.name}
                        onClick={() => modal('Edit tracker', <Editor t={t} />)}
                      >
                        <Icon name="pencil" size={17} />
                      </button>
                      {paused ? (
                        <Pause t={t} />
                      ) : (
                        <button
                          disabled={busy}
                          className="goal-log"
                          title={summary(db, t, today)}
                          onClick={() => (done ? open() : log(t))}
                        >
                          <Icon name={done ? 'check' : 'add'} size={17} />
                          {done ? 'Logged' : 'Log'}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

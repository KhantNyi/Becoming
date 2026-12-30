'use client';
import { useState, useEffect, useRef, useCallback, type ReactNode, type CSSProperties } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { configured, demo, firebase } from '../lib/firebase';
import { cloud } from '../lib/cloud';
import { local } from '../lib/local';
import { day, createLog, type Data, type Tracker, type Memory } from '../lib/model';
import { Context, type Session } from './state';
import { Account, Setup, logout } from './account';
import { Art, Icon } from './ui';
import { Customize } from './trackers';
import { cleanRoom } from '../room';

const pages = { Home: '/', Goals: '/goals', Notes: '/notes', Progress: '/progress' } as const;
type Page = keyof typeof pages;
type Pending = { uid: string; email: string };

export function BeApp({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(),
    [setup, setSetup] = useState<Pending>(),
    [error, setError] = useState('');
  useEffect(() => {
    let attempt = 0;
    async function load(user: Pending | null) {
      const ticket = ++attempt;
      setSession(undefined);
      setSetup(undefined);
      setError('');
      try {
        if (user) {
          const repo = cloud(user.uid);
          if (!(await repo.exists())) {
            if (ticket === attempt) setSetup(user);
            return;
          }
          const data = await repo.load();
          if (ticket === attempt) setSession({ ...user, data, repo });
        } else {
          const data = await local.load();
          if (ticket === attempt) setSession({ repo: local, data });
        }
      } catch (e) {
        if (ticket === attempt) setError(e instanceof Error ? e.message : 'Could not open your data.');
      }
    }
    if (!configured) {
      load(null);
      return () => {
        attempt++;
      };
    }
    const stop = onAuthStateChanged(firebase().auth, (user) =>
      load(user ? { uid: user.uid, email: user.email || user.uid } : null),
    );
    return () => {
      attempt++;
      stop();
    };
  }, []);
  if (error)
    return (
      <main className="panel setup">
        <h2>Unable to open Becoming</h2>
        <p role="alert">{error}</p>
        <button className="primary full" onClick={() => location.reload()}>
          Retry
        </button>
        {configured && (
          <button className="link full" onClick={logout}>
            Sign out
          </button>
        )}
      </main>
    );
  if (session)
    return (
      <Dashboard key={session.uid || 'local'} session={session}>
        {children}
      </Dashboard>
    );
  if (setup) return <Setup {...setup} complete={setSession} />;
  return (
    <div className="loading" role="status">
      <img src="/assets/leaf.svg" alt="" />
      Becoming
    </div>
  );
}

function Dashboard({ children, session }: { children: ReactNode; session: Session }) {
  const { repo, email } = session;
  const [db, setDb] = useState(session.data),
    [today, setToday] = useState(day);
  const [popup, setPopup] = useState<{ title: string; body: ReactNode }>();
  const [notice, setNotice] = useState<{ message: string; undo?: () => void }>();
  const [scene, setScene] = useState<{ icon: number }>(),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locked = useRef(false),
    router = useRouter(),
    path = usePathname();
  const close = () => setPopup(undefined);
  const modal = (title: string, body: ReactNode) => {
    setScene(undefined);
    setNotice(undefined);
    setError('');
    setPopup({ title, body });
  };
  const tell = (message: string, undo?: () => void) => setNotice({ message, undo });
  const play = (icon: number) => {
    if (db.prefs.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) setScene({ icon });
  };
  useEffect(() => {
    setPopup(undefined);
    setScene(undefined);
    setNotice(undefined);
  }, [path]);
  useEffect(() => {
    const id = setInterval(() => setToday(day()), 15000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(undefined), notice.undo ? 6800 : 3000);
      return () => clearTimeout(id);
    }
  }, [notice]);
  useEffect(() => {
    document.body.classList.toggle('quiet', !db.prefs.motion);
  }, [db.prefs.motion]);
  async function persist(next: Data, write: () => Promise<void>) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      await write();
      setDb(next);
      return true;
    } catch (e) {
      setError(
        'Changes were not saved. ' +
          (e instanceof Error ? e.message : 'Check your connection or device storage.'),
      );
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  const save = (next: Data) => persist(next, () => repo.save(next));
  const note = (id: string, value: Memory | null, images?: Map<string, Blob>) => {
    const notes = db.notes.filter((n) => n.id !== id);
    if (value) notes.unshift(value);
    notes.sort((a, b) => b.day.localeCompare(a.day) || (b.createdAt || 0) - (a.createdAt || 0));
    return persist({ ...db, notes }, () => repo.writeNote(id, value, images));
  };
  async function log(t: Tracker, at = new Date(), memo = '') {
    const next = { ...db, logs: [...db.logs] };
    if (!createLog(next, t, at, memo)) return false;
    if (!(await save(next))) return false;
    close();
    play(t.icon);
    tell(t.name + ' logged', () => {
      setScene(undefined);
      save(db);
    });
    return true;
  }
  function go(page: Page) {
    router.push(pages[page]);
  }
  const dismiss = useCallback(() => setScene(undefined), []);
  return (
    <Context.Provider
      value={{ db, today, repo, email, save, log, busy, play, tell, modal, close, note }}
    >
      <div className="shell">
        <header>
          <button className="brand" data-page="Home" onClick={() => go('Home')}>
            <img src="/assets/leaf.svg" alt="" />
            Becoming
          </button>
          <nav aria-label="Main">
            {(Object.keys(pages) as Page[]).map((p) => (
              <button
                key={p}
                data-page={p}
                onClick={() => go(p)}
                aria-current={path === pages[p] ? 'page' : undefined}
              >
                <Icon name={p} />
                {p}
              </button>
            ))}
          </nav>
          <div className="header-tools">
            <button
              id="custom"
              data-action="custom"
              aria-label="Customize"
              onClick={() => modal('Edit Home', <Customize />)}
            >
              <Icon name="custom" />
              <span>Customize</span>
            </button>
            <button
              id="account"
              aria-label="Account"
              title={email || 'Account'}
              onClick={() => modal('Account', <Account />)}
            >
              {email ? email[0].toUpperCase() : <Icon name="account" />}
            </button>
          </div>
        </header>
        {email && (
          <div className="sync">
            {demo ? 'Firebase emulator' : 'Firebase'} · {email} {busy ? ' · Saving…' : ''}
          </div>
        )}
        {error && !popup && (
          <aside id="warning" role="alert">
            {error}
          </aside>
        )}
        <main id="page">{children}</main>
      </div>
      {popup && (
        <Sheet key={popup.title} title={popup.title} close={close}>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {popup.body}
        </Sheet>
      )}
      {notice && (
        <div id="toast" role="status">
          {notice.message}
          {notice.undo && (
            <button
              disabled={busy}
              onClick={() => {
                setNotice(undefined);
                notice.undo?.();
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
      <Celebration scene={scene} dismiss={dismiss} />
    </Context.Provider>
  );
}
function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      id="sheet"
      aria-labelledby="heading"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet-head">
        <h2 id="heading">{title}</h2>
        <button data-action="close" className="circle" aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
function Celebration({ scene, dismiss }: { scene?: { icon: number }; dismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scene) return;
    const stage = ref.current!,
      room = scene.icon === 0,
      duration = room ? 2450 : 1450;
    if (room) cleanRoom(stage);
    const anim = stage.animate(
      [
        { opacity: 0, transform: 'scale(.82)' },
        { opacity: 1, transform: 'scale(1)', offset: 0.1 },
        { opacity: 1, offset: 0.85 },
        { opacity: 0, transform: 'translateY(-10px)' },
      ],
      { duration },
    );
    const timer = setTimeout(dismiss, duration - 10);
    return () => {
      clearTimeout(timer);
      anim.cancel();
      if (room) stage.replaceChildren();
    };
  }, [scene, dismiss]);
  return (
    <div
      id="celebrate"
      key={scene?.icon}
      className={'scene-' + scene?.icon}
      aria-hidden
      hidden={!scene}
      ref={ref}
    >
      {!!scene?.icon && (
        <>
          <Art icon={scene.icon} />
          {[0, 1, 2, 3].map((n) => (
            <i key={n} style={{ '--n': n } as CSSProperties}>
              {['', '☀', '●', '✦', '✦', '💧', '💧', '✦', '✦', '✦', '♥', '●'][scene.icon]}
            </i>
          ))}
        </>
      )}
    </div>
  );
}

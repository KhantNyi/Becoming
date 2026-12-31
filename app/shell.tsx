'use client';
import { useState, useEffect, useRef, useCallback, type ReactNode, type CSSProperties } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { configured, demo, firebase } from '../lib/firebase';
import { cloud } from '../lib/cloud';
import { guestSession } from '../lib/guest';
import { GuestBar } from './guest';
import { ThemeButton } from './theme';
import {
  day,
  createLog,
  goalGrowth,
  plantGrowth,
  illustrations,
  type Data,
  onceDaily,
  uid,
  type TimedSession,
  type Tracker,
  type Memory,
} from '../lib/model';
import { Context, type Session } from './state';
import { Account, SignIn, Setup, logout } from './account';
import { Art, Icon } from './ui';
import { MeasureLog } from './measure';
import { Customize } from './trackers';
import { Watering, Milestone } from './tree';

import { timerConfig, sessionLabel } from '../lib/sessions';
import { Timer } from './sessions/timer';

const pages = {
  Home: '/',
  Goals: '/goals',
  Vision: '/vision',
  Memories: '/notes',
  Progress: '/progress',
} as const;
type Page = keyof typeof pages;
type Moment = { icon: number; logId?: string; tracker?: string };
type Pending = { uid: string; email: string };

export function BeApp({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(),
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
          setSession(null);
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
      load(user?.email && !user.isAnonymous ? { uid: user.uid, email: user.email } : null),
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
  if (session === null)
    return (
      <SignIn
        onGuest={() => {
          router.replace('/');
          setSession(guestSession());
        }}
      />
    );
  if (session)
    return (
      <Dashboard
        key={session.uid ?? 'guest'}
        session={session}
        exitGuest={() => {
          router.replace('/');
          setSession(null);
        }}
      >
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

function Dashboard({
  children,
  session,
  exitGuest,
}: {
  children: ReactNode;
  session: Session;
  exitGuest: () => void;
}) {
  const { repo, email } = session;
  const [db, setDb] = useState(session.data),
    [today, setToday] = useState(day);
  const [timerOpen, showTimer] = useState(false);
  const [popup, setPopup] = useState<{ title: string; body: ReactNode }>();
  const [notice, setNotice] = useState<{
    message: string;
    undo?: () => void;
    drop?: string;
    detail?: string;
  }>();
  const [scene, setScene] = useState<Moment>(),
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
    return () => document.body.classList.remove('quiet');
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
  const save = (next: Data) => {
    if (next.timer !== db.timer) setNotice(undefined);
    return persist(next, () => repo.save(next));
  };
  async function startTimer(t: Tracker) {
    if (db.timer) {
      showTimer(true);
      return;
    }
    const { mode, minutes } = timerConfig(t);
    if (t.paused || mode === 'off') return;
    const timer = {
      tracker: t.id,
      mode,
      minutes,
      since: Date.now(),
      elapsed: 0,
      reviewing: false,
    } as const;
    if (await save({ ...db, timer })) showTimer(true);
  }
  const note = (id: string, value: Memory | null, images?: Map<string, Blob>) => {
    const notes = db.notes.filter((n) => n.id !== id);
    if (value) notes.unshift(value);
    notes.sort((a, b) => b.day.localeCompare(a.day) || (b.createdAt || 0) - (a.createdAt || 0));
    return persist({ ...db, notes }, () => repo.writeNote(id, value, images));
  };
  async function log(
    t: Tracker,
    at = new Date(),
    memo = '',
    amount?: number,
    timed?: { session: TimedSession; photo?: File },
  ) {
    if (timed && db.timer?.tracker !== t.id) return false;
    if (!timed && db.timer?.tracker === t.id && onceDaily(t) && day(at) === day()) {
      close();
      showTimer(true);
      return false;
    }
    if (!timed && t.unit && amount === undefined) {
      modal('Log ' + t.name, <MeasureLog t={t} />);
      return false;
    }
    const next = { ...db, logs: [...db.logs] };
    const entry = createLog(next, t, at, memo, amount, timed?.session);
    if (!entry) {
      if (timed) setError('Could not save this session. Check the goal settings and today’s entries.');
      return false;
    }
    let memory: { id: string; images?: Map<string, Blob> } | undefined;
    if (timed) {
      next.timer = null;
      if (memo || timed.photo) {
        const photo = timed.photo ? uid() : '';
        memory = { id: uid(), images: timed.photo ? new Map([[photo, timed.photo]]) : undefined };
        next.notes = [
          {
            id: memory.id,
            day: entry.day,
            createdAt: entry.at,
            cycle: entry.cycle,
            title: t.name + ' · ' + sessionLabel(timed.session),
            body: memo,
            photos: photo ? [photo] : [],
          },
          ...db.notes,
        ];
      }
    }
    const goal = goalGrowth(next, t),
      plant = plantGrowth(next);
    const advanced = plant.stage > plantGrowth(db).stage;
    if (advanced && plant.mature) {
      next.garden = db.garden.map((record, i) =>
        i === db.garden.length - 1 ? { ...record, completed: day() } : record,
      );
    }
    if (!(await persist(next, () => repo.save(next, memory)))) return false;
    if (timed) {
      showTimer(false);
      setToday(day());
    }
    close();
    if (db.prefs.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScene({ icon: t.icon, tracker: t.id, logId: entry.id });
    }
    const unlocked =
      goal.stage > goalGrowth(db, t).stage ? illustrations[t.icon][goal.stage + 1] : undefined;
    const undo = async () => {
      setScene(undefined);
      const previous = timed ? { ...db, timer: null } : db;
      if (await persist(previous, () => repo.save(previous, memory ? { id: memory.id } : undefined)))
        close();
    };
    if (advanced) {
      setNotice(undefined);
      setPopup({
        title: plant.mature ? 'Fully grown' : 'New growth',
        body: <Milestone goal={t.name} unlocked={unlocked} undo={undo} />,
      });
    } else {
      setNotice({
        message: t.name + ' logged',
        detail: unlocked
          ? 'Unlocked · ' + unlocked
          : plant.mature
            ? '+1 drop for your next plant'
            : 'Plant watered · +1 drop',
        drop: entry.id,
        undo,
      });
    }
    return true;
  }
  function go(page: Page) {
    router.push(pages[page]);
  }
  const dismiss = useCallback(() => setScene(undefined), []);
  const plant = plantGrowth(db);
  return (
    <Context.Provider
      value={{
        db,
        today,
        repo,
        email,
        save,
        log,
        startTimer,
        showTimer,
        busy,
        play,
        tell,
        modal,
        close,
        note,
        watered: scene?.logId,
        activeGoal: scene?.tracker,
      }}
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
                aria-current={
                  path === pages[p] ||
                  (p === 'Goals' && path.startsWith('/tracker/')) ||
                  (p === 'Progress' && path === '/progress/garden')
                    ? 'page'
                    : undefined
                }
              >
                <Icon name={p} />
                {p}
              </button>
            ))}
          </nav>
          <div className="header-tools">
            <ThemeButton />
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
              title={email ?? 'Guest mode'}
              onClick={() => modal('Account', <Account exitGuest={exitGuest} />)}
            >
              {email ? email[0].toUpperCase() : <Icon name="account" />}
            </button>
          </div>
        </header>
        {email ? (
          <div className="sync">
            {demo ? 'Firebase emulator' : 'Firebase'} · {email} {busy ? ' · Saving…' : ''}
          </div>
        ) : (
          <GuestBar exit={exitGuest} />
        )}
        {error && !popup && (
          <aside id="warning" role="alert">
            {error}
          </aside>
        )}
        <main id="page">{children}</main>
      </div>
      {db.timer && <Timer key={db.timer.tracker} timer={db.timer} expanded={timerOpen} error={error} />}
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
        <div id="toast" className={notice.drop ? 'log-toast' : ''} role="status">
          {notice.drop ? (
            <>
              <Watering
                key={notice.drop}
                stage={plant.stage}
                species={plant.species}
                active={!!scene?.logId}
              />
              <span>
                {notice.message}
                <small>{notice.detail}</small>
              </span>
            </>
          ) : (
            notice.message
          )}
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
    el.scrollTop = 0;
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
function Celebration({ scene, dismiss }: { scene?: Moment; dismiss: () => void }) {
  useEffect(() => {
    if (!scene) return;
    const timer = setTimeout(dismiss, scene.logId ? 1800 : 1320);
    return () => clearTimeout(timer);
  }, [scene, dismiss]);
  return (
    <div id="celebrate" aria-hidden hidden={!scene || !!scene.logId}>
      {scene && !scene.logId && (
        <>
          <Art icon={scene.icon} />
          {[0, 1, 2, 3].map((n) => (
            <i key={n} style={{ '--n': n } as CSSProperties}>
              ✦
            </i>
          ))}
        </>
      )}
    </div>
  );
}

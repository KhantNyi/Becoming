import { createContext, useContext, type ReactNode } from 'react';
import type { Data, Repository, Memory, Tracker, TimedSession } from '../lib/model';
export type Session = { data: Data; repo: Repository; email: string | null; uid: string | null };
export type State = {
  db: Data;
  today: string;
  repo: Repository;
  busy: boolean;
  watered?: string;
  activeGoal?: string;
  email: string | null;
  save: (data: Data) => Promise<boolean>;
  note: (id: string, value: Memory | null, files?: Map<string, Blob>) => Promise<boolean>;
  startTimer: (t: Tracker) => void;
  showTimer: (visible: boolean) => void;
  log: (
    t: Tracker,
    at?: Date,
    memo?: string,
    amount?: number,
    timed?: { session: TimedSession; photo?: File },
  ) => Promise<boolean>;
  modal: (title: string, body: ReactNode) => void;
  close: () => void;
  tell: (message: string, undo?: () => void) => void;
  play: (icon: number) => void;
};
export const Context = createContext<State | null>(null);
export function useBecoming() {
  const value = useContext(Context);
  if (!value) throw Error('Missing dashboard context');
  return value;
}

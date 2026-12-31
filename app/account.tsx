'use client';
import { useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { firebase, configured, demo } from '../lib/firebase';
import { local } from '../lib/local';
import { cloud } from '../lib/cloud';
import { Plant } from './illustrations';
import { ThemeButton } from './theme';
import { initial } from '../lib/model';
import { useBecoming, type Session } from './state';

export async function logout() {
  await signOut(firebase().auth);
}
export function Setup({
  email,
  uid,
  complete,
}: {
  email: string;
  uid: string;
  complete: (s: Session) => void;
}) {
  const [error, setError] = useState(''),
    [loading, setLoading] = useState(false);
  async function start(copy: boolean) {
    setLoading(true);
    try {
      const repo = cloud(uid),
        data = copy ? await local.load() : initial();
      const profile = await repo.initialize(data, copy ? local : undefined);
      if (firebase().auth.currentUser?.uid === uid) complete({ repo, data: profile, email, uid });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create profile.');
      setLoading(false);
    }
  }
  return (
    <section className="panel setup">
      <h2>Welcome to Becoming</h2>
      <p>{email}</p>
      <p>
        Start with four ready-made goals, or bring over goals, notes and photos from your previous device
        profile on this browser.
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="primary full" disabled={loading} onClick={() => start(false)}>
        Start fresh
      </button>
      <button className="secondary full" disabled={loading} onClick={() => start(true)}>
        Copy device data
      </button>
      <button className="link full" disabled={loading} onClick={logout}>
        Sign out
      </button>
    </section>
  );
}
export function Account({ exitGuest }: { exitGuest: () => void }) {
  const { email, busy } = useBecoming();
  return (
    <div className="account">
      <p>
        {email ? 'Signed in as ' + email : 'Guest logs, photos and notes disappear on exit or refresh.'}
      </p>
      <button className="primary full" onClick={email ? logout : exitGuest} disabled={busy}>
        {email ? 'Sign out' : 'Exit guest mode'}
      </button>
    </div>
  );
}
export function SignIn({ onGuest }: { onGuest: () => void }) {
  const [signup, setSignup] = useState(false),
    [message, setMessage] = useState(''),
    [sending, setSending] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSending(true);
    try {
      const method = signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      await method(firebase().auth, String(f.get('email')).trim(), String(f.get('password')));
    } catch {
      setMessage(
        signup
          ? 'Could not create this account. Check the email and password or try signing in.'
          : 'Unable to sign in. Check your details and connection.',
      );
      setSending(false);
    }
  }
  return (
    <main className="welcome">
      <div className="welcome-head">
        <div className="brand">
          <img src="/assets/leaf.svg" alt="" />
          Becoming
        </div>
        <ThemeButton />
      </div>
      <section className="welcome-card">
        <div className="welcome-picture">
          <Plant species="Orange tree" stage={5} />
          <p>Every log waters your plant.</p>
        </div>
        <div className="account">
          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="help">
            {signup
              ? 'Keep your goals, notes and garden together.'
              : 'Sign in to your private dashboard.'}
          </p>
          {demo && (
            <p className="help">
              Local Firebase test environment. Use test credentials only. Emulator data is temporary.
            </p>
          )}
          {!configured ? (
            <p role="alert" className="error">
              Sign-in is unavailable. Firebase configuration is missing.
            </p>
          ) : (
            <form onSubmit={submit}>
              <label>
                Email
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  minLength={signup ? 8 : 1}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? 'At least 8 characters' : ''}
                  required
                />
              </label>
              <p role="alert" className="error">
                {message}
              </p>
              <button className="primary full" disabled={sending}>
                {signup ? 'Create account' : 'Sign in'}
              </button>
              <button
                type="button"
                className="link full"
                onClick={() => {
                  setMessage('');
                  setSignup(!signup);
                }}
              >
                {signup ? 'Use an existing account' : 'Create an account'}
              </button>
            </form>
          )}
          <button className="secondary full guest-start" disabled={sending} onClick={onGuest}>
            Try as guest
          </button>
        </div>
      </section>
    </main>
  );
}

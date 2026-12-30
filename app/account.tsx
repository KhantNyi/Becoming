'use client';
import { useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { firebase, configured, demo } from '../lib/firebase';
import { local } from '../lib/local';
import { cloud } from '../lib/cloud';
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
        Start empty or copy your trackers, notes, photos and history from this browser into this{' '}
        {demo ? 'emulator' : 'Firebase'} account. The local copy stays separate.
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="primary full" disabled={loading} onClick={() => start(true)}>
        Copy device data
      </button>
      <button className="secondary full" disabled={loading} onClick={() => start(false)}>
        Start fresh
      </button>
      <button className="link full" disabled={loading} onClick={logout}>
        Sign out
      </button>
    </section>
  );
}
export function Account() {
  const { email, busy } = useBecoming();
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
  if (!configured)
    return <p>This device stores your data locally. Configure Firebase to enable sign-in.</p>;
  return (
    <div className="account">
      {demo && (
        <p className="help">
          Local Firebase test environment. Use test credentials only. Emulator data is temporary.
        </p>
      )}
      {email ? (
        <>
          <p>Signed in as {email}</p>
          <button className="primary full" onClick={logout} disabled={busy}>
            Sign out
          </button>
        </>
      ) : (
        <form onSubmit={submit}>
          <p>You’re using this device’s local profile.</p>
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
          <button className="primary full" disabled={sending || busy}>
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
    </div>
  );
}

import { initializeApp, getApps } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

export const demo = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === '1';
const options = demo
  ? {
      projectId: 'demo-becoming',
      apiKey: 'demo-becoming',
      appId: '1:123456:web:local',
      authDomain: 'demo-becoming.firebaseapp.com',
    }
  : {
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    };
export const configured = Object.values(options).every(Boolean);
function init() {
  const existing = getApps().find((a) => a.name === 'becoming');
  const app = existing ?? initializeApp(options, 'becoming');
  const auth = getAuth(app),
    db = getFirestore(app);
  if (demo && !existing) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8187);
  }
  return { auth, db };
}
let client: ReturnType<typeof init> | undefined;
export function firebase() {
  if (!configured) throw Error('Missing Firebase web configuration');
  return (client ??= init());
}

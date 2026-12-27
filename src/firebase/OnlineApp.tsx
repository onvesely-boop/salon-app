import { useEffect, useMemo, useState } from 'react';
import { App } from '../App';
import { DeniedScreen, LoginScreen } from '../screens/LoginScreen';
import { FirestoreStore } from './FirestoreStore';
import { session, type User } from './session';
import { db, isTestProject } from './setup';

/** Chooses between the login screen and the app. */
export function OnlineApp() {
  const [user, setUser] = useState<User | null | undefined>(undefined); // undefined: not known yet
  useEffect(() => session.watch(setUser), []);
  if (user === undefined) return null;
  return user ? <SignedIn key={user.uid} user={user} /> : <LoginScreen signIn={session.signIn} />;
}

function SignedIn({ user }: { user: User }) {
  const store = useMemo(() => new FirestoreStore(db, user.uid, isTestProject ? 'test' : 'live'), [user.uid]);
  const [denied, setDenied] = useState(false);
  useEffect(() => store.problems((p) => p === 'denied' && setDenied(true)), [store]);
  if (denied) return <DeniedScreen email={user.email} onSignOut={session.signOut} />;
  return <App store={store} account={{ email: user.email, signOut: session.signOut }} />;
}

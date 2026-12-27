import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import type { LoginError } from '../screens/LoginScreen';
import { auth } from './setup';

export type User = { uid: string; email: string };

const ERRORS: Record<string, LoginError> = {
  'auth/invalid-credential': 'credentials',
  'auth/invalid-email': 'credentials',
  'auth/user-not-found': 'credentials',
  'auth/wrong-password': 'credentials',
  'auth/network-request-failed': 'offline',
  'auth/too-many-requests': 'tooMany',
};

export const session = {
  watch: (cb: (user: User | null) => void) =>
    onAuthStateChanged(auth, (u) => cb(u && { uid: u.uid, email: u.email ?? '' })),

  async signIn(email: string, password: string): Promise<LoginError | null> {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return null;
    } catch (error) {
      return ERRORS[(error as { code?: string }).code ?? ''] ?? 'other';
    }
  },

  signOut: () => signOut(auth),
};

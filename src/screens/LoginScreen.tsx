import { useState, type FormEvent } from 'react';
import { cs } from '../i18n/cs';

export type LoginError = keyof typeof cs.login.errors;

type Props = { signIn: (email: string, password: string) => Promise<LoginError | null> };

export function LoginScreen({ signIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<LoginError | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(await signIn(email.trim(), password));
    setBusy(false);
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>{cs.login.title}</h1>
        <div className="field">
          <label htmlFor="email">{cs.login.email}</label>
          <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">{cs.login.password}</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div className="login-error" role="alert">{cs.login.errors[error]}</div>}
        <button className="button-main" type="submit" aria-disabled={busy}>{busy ? cs.login.busy : cs.login.submit}</button>
      </form>
    </main>
  );
}

export function DeniedScreen({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  return (
    <main className="login">
      <form onSubmit={(e) => e.preventDefault()}>
        <h1>{cs.denied.title}</h1>
        <p>{cs.account.signedIn(email)}</p>
        <p>{cs.denied.text}</p>
        <button className="button-outline" type="button" onClick={onSignOut}>{cs.account.signOut}</button>
      </form>
    </main>
  );
}

import { LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../services/api';
import type { Session } from '../types/api';

interface Props {
  notice: string | null;
  demo: boolean;
  onSignedIn: (session: Session) => void;
}

const inputClass =
  'mt-1.5 h-11 w-full rounded-lg border border-control bg-card px-3.5 text-base outline-none focus:border-accent focus:ring-3 focus:ring-accent/20';

export function SignIn({ notice, demo, onSignedIn }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await api.login(String(form.get('username')).trim(), String(form.get('password'))));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Sign-in failed. Try again.');
      setBusy(false);
    }
  };

  return (
    <main className="shell flex flex-1 items-start justify-center py-12 sm:py-20">
      <div className="panel w-full max-w-[400px] p-6 sm:p-8">
        <h1 className="text-xl font-bold">Sign in to Void Lookup</h1>
        <p className="mt-1 text-sm text-muted">{notice ?? 'Number records are available to authorized accounts only.'}</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Username
            <input name="username" autoComplete="username" autoCapitalize="none" required maxLength={80} className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input name="password" type="password" autoComplete="current-password" required maxLength={200} className={inputClass} />
          </label>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {busy && <LoaderCircle aria-hidden size={17} className="animate-spin" />}
            Sign in
          </button>
        </form>
        {demo && (
          <p className="mt-5 border-t border-line pt-4 text-[13px] text-muted">
            This is a demo with fictional records. Use <span className="font-mono text-text">analyst</span>,{' '}
            <span className="font-mono text-text">viewer</span> or <span className="font-mono text-text">guest</span> with the demo
            password set on the server.
          </p>
        )}
      </div>
    </main>
  );
}

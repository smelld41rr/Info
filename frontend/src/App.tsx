import { Fingerprint } from './components/Fingerprint';
import { Ban, SearchX, Terminal, ShieldCheck, FlaskConical, ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { ErrorState } from './components/ErrorState';
import { Header } from './components/Header';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { PrivacyDialog } from './components/PrivacyDialog';
import { ResultCard } from './components/ResultCard';
import { ResultSummary } from './components/ResultSummary';
import { SearchBar } from './components/SearchBar';
import { SignIn } from './components/SignIn';
import { useToast } from './components/Toast';
import { useLookup } from './hooks/useLookup';
import { api, ApiError } from './services/api';
import type { Session } from './types/api';
import { COUNTRIES, parseNumber } from './utils/phone';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionError, setSessionError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState('91');
  const [number, setNumber] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { state, search, reset } = useLookup();
  const toast = useToast();

  const loadSession = useCallback(() => {
    setSessionError(null);
    api.session().then(setSession, (e: unknown) =>
      setSessionError(e instanceof ApiError ? e : new ApiError('INTERNAL', 'Void Lookup could not start.')),
    );
  }, []);
  useEffect(loadSession, [loadSession]);

  const clear = useCallback(() => {
    reset();
    setNumber('');
    setInputError(null);
    inputRef.current?.focus();
  }, [reset]);

  // An expired session returns to sign-in and drops anything on screen.
  const expired = state.status === 'error' && state.error.code === 'UNAUTHENTICATED' ? state.error.message : null;
  useEffect(() => {
    if (!expired) return;
    reset();
    setNumber('');
    setNotice(expired);
    setSession((s) => s && { ...s, user: null, samples: [] });
  }, [expired, reset]);

  const run = (value: string, code = countryCode) => {
    const parsed = parseNumber(code, value);
    if (!parsed) {
      reset(); // never leave another number's result under the error
      const country = COUNTRIES.find((c) => c.code === code)!;
      setInputError(
        value.trim() ? `Enter a valid ${country.length}-digit mobile number for ${country.name}.` : 'Enter a phone number to search.',
      );
      inputRef.current?.focus();
      return;
    }
    setInputError(null);
    void search(code, parsed);
  };

  const signOut = async () => {
    try {
      setSession(await api.logout());
      setNotice(null);
      reset();
      setNumber('');
      setInputError(null);
    } catch {
      toast('Sign-out failed. Try again.', 'error');
    }
  };

  const user = session?.user ?? null;
  const canLookup = user?.canLookup ?? false;
  const invalidOnServer = state.status === 'error' && state.error.code === 'INVALID_NUMBER' ? state.error.message : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header demo={session?.demo ?? false} online={!!session} user={session?.loginRequired ? user : null} onHome={clear} onSignOut={signOut} />

      {sessionError && (
        <main className="shell flex-1 py-8"><ErrorState title="Void Lookup is unavailable right now" error={sessionError} onRetry={loadSession} /></main>
      )}
      {!sessionError && !session && <main className="flex-1" aria-busy="true" />}
      {!sessionError && session && !user && <SignIn notice={notice} demo={session.demo} onSignedIn={setSession} />}

      {!sessionError && session && user && (
        <main className="flex-1">
          <div className="shell">
            <div className="hero">
              <Fingerprint />
              <h1>Phone Number<br /><span>Lookup<span aria-hidden="true">_</span></span></h1>
              <p>{session.demo ? "Demo mode. Only fictional sample numbers return records." : "Search authorized records by mobile number."}</p>
            </div>
            <div className="console panel">
              <div className="console-title">
                <Terminal size={19} /> Lookup console
                <span aria-hidden="true" />
              </div>
              <div className="console-body">
                <SearchBar
                  countryCode={countryCode}
                  number={number}
                  error={inputError ?? invalidOnServer}
                  loading={state.status === 'loading'}
                  disabled={!canLookup}
                  inputRef={inputRef}
                  onCountryChange={(code) => {
                    setCountryCode(code);
                    setInputError(null);
                  }}
                  onNumberChange={(value) => {
                    setNumber(value);
                    setInputError(null);
                  }}
                  onSubmit={() => run(number)}
                  onClear={clear}
                />
                <p className="mask-note"><ShieldCheck size={15} /> Personal details are masked.</p>
              </div>
            </div>
          </div>

          <div className="shell py-5">
            <p role="status" className="sr-only">
              {state.status === 'success' && `${state.data.totalRecords} ${state.data.totalRecords === 1 ? 'record' : 'records'} found`}
            </p>

            {!canLookup && (
              <EmptyState icon={Ban} title="Your account cannot search numbers">
                <p>You are signed in, but lookup permission has not been granted. Ask your administrator for access.</p>
              </EmptyState>
            )}

            {canLookup && (state.status === 'idle' || invalidOnServer) && (
              <section>
                <p className="sr-only">Search a number to see its records</p>
                {session.samples.length > 0 && (
                  <div className="samples">
                    <h2><FlaskConical size={17} /> Demo lookups</h2>
                    <ul>
                      {session.samples.map((sample) => (
                        <li key={sample.number}>
                          <button
                            type="button"
                            onClick={() => {
                              setCountryCode('91');
                              setNumber(sample.number);
                              run(sample.number, '91');
                            }}
                          >
                            <span>{sample.label}</span>
                            <span className="sample-number" aria-hidden="true">+91 {sample.number.slice(0,5)} {sample.number.slice(5)}</span>
                            <ArrowUpRight size={16} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {state.status === 'loading' && <LoadingSkeleton />}

            {state.status === 'error' && !expired && !invalidOnServer && (
              <ErrorState error={state.error} onRetry={() => run(number)} />
            )}

            {state.status === 'success' && (
              <div className="space-y-4">
                <ResultSummary data={state.data} />
                {state.data.records.length === 0 ? (
                  <EmptyState icon={SearchX} title={session.demo ? 'No records found' : 'No records available to this account'}>
                    {session.demo
                      ? <p>This demo only searches fictional records. Try +91 90000 00001.</p>
                      : <p>Check the number and country code. Results require an exact number match and a provider access group assigned to your account.</p>}
                  </EmptyState>
                ) : (
                  state.data.records.map((record, i) => (
                    <ResultCard
                      key={`${state.runId}-${record.id}`}
                      record={record}
                      index={i}
                      total={state.data.records.length}
                      maskedNumber={state.data.query.maskedNumber}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        </main>
      )}

      <footer className="shell flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pb-6 text-[13px] text-muted-on-bg">
        <p>For educational purposes only.</p>
        <a href="https://github.com/danishcodepy" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 py-2 font-mono text-accent hover:underline underline-offset-4">
          GitHub @danishcodepy <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <PrivacyDialog session={session} />
      </footer>
    </div>
  );
}

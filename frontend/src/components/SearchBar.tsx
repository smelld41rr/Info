import { ChevronDown, LoaderCircle, Search, X } from 'lucide-react';
import type { FormEvent, RefObject } from 'react';
import { COUNTRIES } from '../utils/phone';

interface Props {
  countryCode: string;
  number: string;
  error: string | null;
  loading: boolean;
  disabled: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onCountryChange: (code: string) => void;
  onNumberChange: (number: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function SearchBar(props: Props) {
  const { countryCode, number, error, loading, disabled, inputRef } = props;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    props.onSubmit();
  };
  return (
    <form onSubmit={submit} noValidate role="search" className="w-full">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div
          className={`flex h-14 min-w-0 shrink-0 items-center rounded-md sm:flex-1 sm:shrink border bg-card transition-shadow focus-within:ring-3 focus-within:ring-accent/20 ${
            error ? 'border-danger' : 'border-control focus-within:border-accent'
          }`}
        >
          <div className="relative flex h-full shrink-0 items-center gap-1.5 rounded-l-md border-r border-line pr-3 pl-4 has-focus-visible:bg-accent-soft">
            <span aria-hidden className="font-mono text-[15px] font-medium">+{countryCode}</span>
            <ChevronDown aria-hidden size={14} className="text-muted" />
            <select
              aria-label="Country code"
              value={countryCode}
              disabled={disabled}
              onChange={(e) => props.onCountryChange(e.target.value)}
              className="absolute inset-0 size-full bg-card text-base text-text opacity-0"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} (+{c.code})
                </option>
              ))}
            </select>
          </div>
          <input
            ref={inputRef}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={24}
            aria-label="Phone number"
            aria-invalid={error !== null}
            aria-describedby={error ? 'number-error' : undefined}
            placeholder="Enter a phone number"
            value={number}
            disabled={disabled}
            onChange={(e) => props.onNumberChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') props.onClear();
            }}
            className="h-full min-w-0 flex-1 bg-transparent px-4 font-mono text-base outline-none placeholder:text-[15px] placeholder:text-muted"
          />
          {number && (
            <button
              type="button"
              onClick={props.onClear}
              aria-label="Clear search"
              className="mr-1 grid size-10 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:text-text"
            >
              <X aria-hidden size={17} />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={disabled}
          aria-busy={loading}
          className="flex h-14 items-center justify-center gap-2 rounded-md bg-accent px-6 font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50 sm:w-40"
        >
          {loading ? <LoaderCircle aria-hidden size={18} className="animate-spin" /> : <Search aria-hidden size={18} />}
          Search
        </button>
      </div>
      {error && (
        <p id="number-error" role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

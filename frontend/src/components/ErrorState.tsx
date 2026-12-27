import { Ban, Clock, FileWarning, Hourglass, ServerCrash, WifiOff, type LucideIcon } from 'lucide-react';
import type { ApiError } from '../services/api';
import { EmptyState } from './EmptyState';

const VIEWS: Record<string, { icon: LucideIcon; title: string; retry: boolean }> = {
  FORBIDDEN: { icon: Ban, title: 'You do not have access', retry: false },
  PROVIDER_TIMEOUT: { icon: Clock, title: 'The search timed out', retry: true },
  RATE_LIMITED: { icon: Hourglass, title: 'Too many searches', retry: false },
  QUOTA_EXCEEDED: { icon: Hourglass, title: 'Daily limit reached', retry: false },
  PROVIDER_RATE_LIMITED: { icon: Hourglass, title: 'The data source is busy', retry: true },
  UNEXPECTED_RESPONSE: { icon: FileWarning, title: 'We could not read the response', retry: true },
  NETWORK: { icon: WifiOff, title: 'No connection to Void Lookup', retry: true },
};
const FALLBACK = { icon: ServerCrash, title: 'The search could not be completed', retry: true };

function waitText(seconds: number): string {
  if (seconds < 90) return `${seconds} seconds`;
  if (seconds < 5400) return `${Math.round(seconds / 60)} minutes`;
  return `${Math.round(seconds / 3600)} hours`;
}

interface Props {
  error: ApiError;
  onRetry: () => void;
  /** Overrides the search wording when something else failed. */
  title?: string;
}

export function ErrorState({ error, onRetry, title }: Props) {
  const view = VIEWS[error.code] ?? FALLBACK;
  return (
    <EmptyState icon={view.icon} title={title ?? view.title} tone="error">
      <p>
        {error.message}
        {error.retryAfterSeconds ? ` Try again in about ${waitText(error.retryAfterSeconds)}.` : ''}
      </p>
      {view.retry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 h-10 rounded-lg border border-control px-4 text-sm font-semibold text-text transition-colors hover:border-accent hover:text-accent"
        >
          Try again
        </button>
      )}
      {error.requestId && <p className="mt-4 text-[13px] wrap-anywhere">Support reference: <span className="font-mono">{error.requestId}</span></p>}
    </EmptyState>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../services/api';
import type { LookupResponse } from '../types/api';

export type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: LookupResponse; runId: number }
  | { status: 'error'; error: ApiError };

/** Results live in memory only and disappear on reload or sign-out. */
export function useLookup() {
  const [state, setState] = useState<LookupState>({ status: 'idle' });
  const active = useRef<AbortController | null>(null);
  const runs = useRef(0);

  const reset = useCallback(() => {
    active.current?.abort();
    active.current = null;
    setState({ status: 'idle' });
  }, []);

  const search = useCallback(async (countryCode: string, number: string) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const runId = ++runs.current;
    setState({ status: 'loading' });
    try {
      const data = await api.lookup(countryCode, number, controller.signal);
      if (!controller.signal.aborted) setState({ status: 'success', data, runId });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({
        status: 'error',
        error: error instanceof ApiError ? error : new ApiError('INTERNAL', 'Something went wrong.'),
      });
    }
  }, []);

  useEffect(() => () => active.current?.abort(), []);
  return { state, search, reset };
}

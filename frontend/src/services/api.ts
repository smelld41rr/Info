import type { z } from 'zod';
import { errorSchema, lookupResponseSchema, sessionSchema } from '../types/api';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly requestId?: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, schema: z.ZodType<T>, body?: unknown, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'include',
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    data = await response.json().catch((error: unknown) => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw timeout.aborted
      ? new ApiError('PROVIDER_TIMEOUT', 'The request took too long.')
      : new ApiError('NETWORK', 'Void Lookup could not reach the server. Check your connection and try again.');
  }
  if (!response.ok) {
    const parsed = errorSchema.safeParse(data);
    if (!parsed.success) throw new ApiError('INTERNAL', 'The server could not complete the request.');
    const { code, message, requestId, retryAfterSeconds } = parsed.data.error;
    throw new ApiError(code, message, requestId, retryAfterSeconds);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError('UNEXPECTED_RESPONSE', 'The server sent a response we could not read safely.');
  return parsed.data;
}

export const api = {
  session: () => request('/auth/session', sessionSchema),
  login: (username: string, password: string) => request('/auth/login', sessionSchema, { username, password }),
  logout: () => request('/auth/logout', sessionSchema, {}),
  lookup: (countryCode: string, number: string, signal: AbortSignal) =>
    request('/lookup', lookupResponseSchema, { countryCode: `+${countryCode}`, number }, signal),
};

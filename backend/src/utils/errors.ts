export type ErrorCode =
  | 'BAD_REQUEST'
  | 'INVALID_NUMBER'
  | 'INVALID_CREDENTIALS'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'QUOTA_EXCEEDED'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_RATE_LIMITED'
  | 'PROVIDER_ERROR'
  | 'UNEXPECTED_RESPONSE'
  | 'INTERNAL';

const DEFAULTS: Record<ErrorCode, [status: number, message: string]> = {
  BAD_REQUEST: [400, 'The request could not be read.'],
  INVALID_NUMBER: [400, 'Enter a valid phone number for the selected country.'],
  INVALID_CREDENTIALS: [401, 'The username or password is incorrect.'],
  UNAUTHENTICATED: [401, 'Your session has ended. Sign in to continue.'],
  FORBIDDEN: [403, 'Your account does not have permission to do this.'],
  NOT_FOUND: [404, 'Not found.'],
  RATE_LIMITED: [429, 'Too many requests. Wait a moment and try again.'],
  QUOTA_EXCEEDED: [429, 'You have reached the daily limit for different phone numbers.'],
  PROVIDER_TIMEOUT: [504, 'The data source took too long to respond.'],
  PROVIDER_RATE_LIMITED: [503, 'The data source is limiting requests right now.'],
  PROVIDER_ERROR: [502, 'The data source could not complete the request.'],
  UNEXPECTED_RESPONSE: [502, 'The data source sent a response we could not read safely.'],
  INTERNAL: [500, 'Something went wrong on our side.'],
};

/** Messages are fixed text so personal data can never leak through an error. */
export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    readonly retryAfterSeconds?: number,
  ) {
    super(DEFAULTS[code][1]);
    this.status = DEFAULTS[code][0];
  }
}

import axios, { AxiosHeaders } from 'axios';
import { z } from 'zod';
export type ApiErrorKind =
  'configuration' | 'http' | 'network' | 'cancelled' | 'unknown';
const errorSchema = z.object({
  error: z.object({
    code: z.string().max(100),
    message: z.string().max(500),
    fields: z.record(z.string(), z.array(z.string().max(200))).optional(),
    retryAfter: z.number().positive().optional(),
  }),
  requestId: z.string().max(100).optional(),
});
export class ApiError extends Error {
  override readonly name = 'ApiError';
  constructor(
    message: string,
    readonly kind: ApiErrorKind,
    readonly status: number | undefined = undefined,
    readonly code = 'REQUEST_FAILED',
    readonly requestId?: string,
    readonly fields?: Record<string, string[]>,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isCancel(error))
    return new ApiError('The request was cancelled.', 'cancelled');
  if (axios.isAxiosError(error)) {
    const parsed = errorSchema.safeParse(error.response?.data);
    const headers = error.response?.headers;
    const retry =
      headers instanceof AxiosHeaders
        ? headers.get('retry-after')
        : (headers?.['retry-after'] ?? headers?.['Retry-After']);
    const seconds =
      typeof retry === 'string' || typeof retry === 'number'
        ? Number(retry)
        : Number.NaN;
    return new ApiError(
      error.response
        ? 'The request could not be completed.'
        : 'Unable to reach the server. Please try again.',
      error.response ? 'http' : 'network',
      error.response?.status,
      parsed.success ? parsed.data.error.code : 'REQUEST_FAILED',
      parsed.success ? parsed.data.requestId : undefined,
      parsed.success ? parsed.data.error.fields : undefined,
      parsed.success && parsed.data.error.retryAfter
        ? parsed.data.error.retryAfter
        : Number.isFinite(seconds) && seconds > 0
          ? Math.ceil(seconds)
          : undefined,
    );
  }
  return new ApiError('An unexpected request error occurred.', 'unknown');
}
const messages: Record<string, string> = {
  SIGN_OUT_REQUIRED: 'Complete sign-out before continuing setup.',
  INVALID_ADMIN_SETUP:
    'This setup link cannot be used. Check your password or ask the authorized operator for a new invitation.',
  ADMIN_SETUP_REQUIRED:
    'Use your administrator setup invitation, or ask the authorized operator for a new one.',
  SESSION_EXISTS:
    'Sign out of the current account before continuing this setup.',
  API_UNAVAILABLE:
    'Sign-in is temporarily unavailable. Please try again later.',
  INVALID_CREDENTIALS:
    'Unable to sign in. Check your details and ensure your email is verified.',
  INVALID_CHALLENGE:
    'The code or link is invalid, expired, or already used. Try again or restart this step.',
  INVALID_REGISTRATION_FLOW:
    'This signup belongs to another or expired browser flow. Sign in or start signup again.',
  REGISTRATION_EXPIRED:
    'This signup continuation has expired. Sign in to continue.',
  REGISTRATION_CLAIMED:
    'This signup continuation was already used. Sign in to continue.',
  REGISTRATION_NOT_READY:
    'Email verification is still pending. Check your email to continue.',
  EMAIL_UNAVAILABLE: 'Email delivery is unavailable. Please try again later.',
  SMS_UNAVAILABLE:
    'SMS is currently unavailable. Choose an available authenticator method.',
  RATE_LIMITED: 'Too many attempts. Please wait before trying again.',
  RESEND_COOLDOWN: 'Please wait before requesting another code.',
  RESEND_LIMIT: 'Start a new verification request to continue.',
  CSRF_REJECTED: 'Your browser session changed. Reload the page and try again.',
  FORBIDDEN: 'This account cannot access that workspace.',
  AUTHENTICATION_REQUIRED: 'Your session has expired. Please sign in again.',
  VALIDATION_ERROR: 'Please check the highlighted fields.',
  COORDINATION_UNAVAILABLE:
    'Use an up-to-date browser over HTTPS or localhost to sign in securely.',
};
export function authErrorMessage(error: unknown): string {
  const value = toApiError(error);
  return messages[value.code] ?? value.message;
}

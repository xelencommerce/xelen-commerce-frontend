import { apiClient, apiData } from '@/lib/api/client';
import {
  adminSetupContextSchema,
  acceptedSchema,
  authenticatedSchema,
  challengeSchema,
  csrfSchema,
  enrollmentSchema,
  factorResponseSchema,
  statusSchema,
  userSchema,
  registrationSchema,
  registrationStatusSchema,
  emailVerifiedSchema,
  registrationClaimSchema,
} from '../types/api';
import type { Factor, AdminSetupValues } from '../types/api';
import type { LoginValues, ResetPasswordValues } from '../schemas/auth-schemas';
import type { SignupValues } from '../schemas/signup-schemas';
const post = <T>(
  path: string,
  data: unknown,
  parse: (value: unknown) => T,
  authRequired = false,
) =>
  apiData(
    apiClient,
    { method: 'POST', url: `/auth/${path}`, data, authRequired },
    parse,
  );
export const authApi = {
  adminSetupContext: (token: string, signal?: AbortSignal) =>
    apiData(
      apiClient,
      {
        method: 'POST',
        url: '/auth/admin-setup/context',
        data: { token },
        ...(signal ? { signal } : {}),
      },
      (value) => adminSetupContextSchema.parse(value),
    ),
  acceptAdminSetup: (token: string, values: AdminSetupValues) =>
    post('admin-setup/accept', { token, ...values }, (value) =>
      challengeSchema.parse(value),
    ),
  register: (data: SignupValues) =>
    post('register', data, (value) => registrationSchema.parse(value)),
  login: (data: LoginValues) =>
    post('login', data, (value) => challengeSchema.parse(value)),
  verifyEmail: (token: string) =>
    post('verify-email', { token }, (value) =>
      emailVerifiedSchema.parse(value),
    ),
  registrationStatus: (id: string, signal?: AbortSignal) =>
    apiData(
      apiClient,
      {
        method: 'GET',
        url: `/auth/registration/${encodeURIComponent(id)}/status`,
        ...(signal ? { signal } : {}),
      },
      (value) => registrationStatusSchema.parse(value),
    ),
  claimRegistration: (id: string) =>
    post(`registration/${encodeURIComponent(id)}/claim`, {}, (value) =>
      registrationClaimSchema.parse(value),
    ),
  resendEmail: (email: string, registrationFlowId?: string) =>
    post(
      'verify-email/resend',
      { email, ...(registrationFlowId ? { registrationFlowId } : {}) },
      (value) =>
        acceptedSchema
          .extend({
            registrationFlowId:
              registrationSchema.shape.registrationFlowId.optional(),
            expiresIn: registrationSchema.shape.expiresIn.optional(),
          })
          .parse(value),
    ),
  forgotPassword: (email: string) =>
    post('forgot-password', { email }, (value) => acceptedSchema.parse(value)),
  resetPassword: (token: string, data: ResetPasswordValues) =>
    post('reset-password', { token, ...data }, (value) =>
      statusSchema.parse(value),
    ),
  challenge: (challengeToken: string, method: Factor, phone?: string) =>
    post(
      'mfa/challenge',
      { challengeToken, method, ...(phone ? { phone } : {}) },
      (value) => factorResponseSchema.parse(value),
    ),
  setup: (challengeToken: string) =>
    post('mfa/totp/setup', { challengeToken }, (value) =>
      enrollmentSchema.parse(value),
    ),
  verify: (challengeToken: string, code: string, enrolling: boolean) =>
    post(
      enrolling ? 'mfa/totp/confirm' : 'mfa/verify',
      { challengeToken, code },
      (value) => authenticatedSchema.parse(value),
    ),
  resend: (challengeToken: string) =>
    post('mfa/resend', { challengeToken }, (value) =>
      factorResponseSchema.parse(value),
    ),
  csrf: () =>
    apiData(apiClient, { method: 'GET', url: '/auth/csrf' }, (value) =>
      csrfSchema.parse(value),
    ),
  refresh: () =>
    post('refresh', {}, (value) => authenticatedSchema.parse(value)),
  me: (signal?: AbortSignal) =>
    apiData(
      apiClient,
      {
        method: 'GET',
        url: '/auth/me',
        authRequired: true,
        ...(signal ? { signal } : {}),
      },
      (value) => userSchema.parse(value),
    ),
  logout: (all = false) =>
    apiData(
      apiClient,
      {
        method: 'POST',
        url: all ? '/auth/logout-all' : '/auth/logout',
        data: {},
        authRequired: true,
        authRetried: true,
      },
      (value) => statusSchema.parse(value),
    ),
};

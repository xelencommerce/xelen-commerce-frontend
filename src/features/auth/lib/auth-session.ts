import type { QueryClient } from '@tanstack/react-query';
import { ApiError, toApiError } from '@/lib/api/api-error';
import type { AuthenticationTransport } from '@/lib/api/client';
import { authApi } from '../services/auth-api';
import type {
  Challenge,
  CurrentUser,
  Enrollment,
  Factor,
  AdminSetupValues,
} from '../types/api';
import type { LoginValues } from '../schemas/auth-schemas';
import type { SignupValues } from '../schemas/signup-schemas';
import { readRegistrationId, saveRegistrationId } from './registration-storage';
const logoutKey = 'xelen.auth.logout-pending';
export interface FlowView {
  status: Challenge['status'];
  availableMethods: Factor[];
  unavailableMethods: NonNullable<Challenge['unavailableMethods']>;
  expiresAt: number;
  method?: Factor;
  maskedDestination?: string;
  resendAt?: number;
}
export interface SessionView {
  generation: number;
  status: 'restoring' | 'anonymous' | 'ready' | 'error';
  email: string;
  resendAt: number;
  flow?: FlowView | undefined;
  hasEnrollment: boolean;
  hasRecoveryCodes: boolean;
  logoutPending?: boolean;
  error?: ApiError | undefined;
  activeTenant?: string | undefined;
  registrationId?: string | undefined;
}
export class AuthSession implements AuthenticationTransport {
  private token: string | undefined;
  private csrf: string | undefined;
  private expiresAt = 0;
  private challenge: Challenge | undefined;
  private enrollment: Enrollment | undefined;
  private recoveryCodes: string[] = [];
  private listeners = new Set<() => void>();
  private refreshPromise: Promise<void> | undefined;
  private restorePromise: Promise<void> | undefined;
  private setupPromise: Promise<void> | undefined;
  private claimPromise: Promise<'MFA' | 'SIGN_IN_REQUIRED'> | undefined;
  private channel: BroadcastChannel | undefined;
  private revoking = false;
  private flowVersion = 0;
  private flowLeaveTimer: ReturnType<typeof setTimeout> | undefined;
  private userId: string | undefined;
  private readonly sender = crypto.randomUUID();
  private view: SessionView = {
    generation: 0,
    status: 'restoring',
    email: '',
    resendAt: 0,
    hasEnrollment: false,
    hasRecoveryCodes: false,
    registrationId: readRegistrationId(),
  };
  constructor(
    private readonly queries: QueryClient,
    private readonly api = authApi,
    private readonly preloadWorkspaces: () => void = () => undefined,
  ) {}
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  generation = () => this.view.generation;
  getAccessToken = () =>
    this.view.status === 'ready' || this.revoking ? this.token : undefined;
  getCsrfToken = () => {
    // Read on every request: another tab can rotate the CSRF cookie.
    const values =
      typeof document === 'undefined'
        ? []
        : document.cookie.split(';').map((value) => value.trim());
    for (const name of ['__Host-xelen_csrf', 'xelen_csrf']) {
      const cookie = values.find((value) => value.startsWith(`${name}=`));
      if (cookie) return decodeURIComponent(cookie.slice(name.length + 1));
    }
    return this.csrf;
  };
  private update(patch: Partial<SessionView>) {
    this.view = { ...this.view, ...patch };
    this.listeners.forEach((listener) => listener());
  }
  private pendingLogout() {
    try {
      return localStorage.getItem(logoutKey) !== null;
    } catch {
      return true;
    }
  }
  private setLogoutPending(value: boolean, all = false) {
    try {
      if (value) localStorage.setItem(logoutKey, all ? 'all' : 'true');
      else localStorage.removeItem(logoutKey);
    } catch {
      /* Session remains memory-only; restoration fails closed. */
    }
    this.update({ logoutPending: value });
  }
  private broadcast(
    event:
      'logout' | 'session-changed' | 'email-verified' | 'registration-changed',
  ) {
    this.channel?.postMessage({ event, sender: this.sender });
  }
  connect() {
    if (typeof BroadcastChannel === 'undefined') return () => undefined;
    this.channel = new BroadcastChannel('xelen-auth-events');
    this.channel.onmessage = (message: MessageEvent<unknown>) => {
      const value = message.data;
      if (
        !value ||
        typeof value !== 'object' ||
        !('sender' in value) ||
        value.sender === this.sender ||
        !('event' in value)
      )
        return;
      if (value.event === 'logout' || value.event === 'session-changed') {
        this.clear();
        if (value.event === 'session-changed' && !this.pendingLogout())
          void (this.refreshPromise ?? Promise.resolve())
            .catch(() => undefined)
            .then(() => this.restore());
      }
      if (
        value.event === 'email-verified' ||
        value.event === 'registration-changed'
      )
        void this.queries.invalidateQueries({
          queryKey: ['auth', 'registration'],
        });
    };
    const channel = this.channel;
    const storage = (event: StorageEvent) => {
      if (event.key === logoutKey && event.newValue !== null) this.clear();
    };
    window.addEventListener('storage', storage);
    return () => {
      channel.close();
      window.removeEventListener('storage', storage);
      if (this.channel === channel) this.channel = undefined;
    };
  }
  private async locked<T>(work: () => Promise<T>): Promise<T> {
    if (!navigator.locks || typeof BroadcastChannel === 'undefined')
      throw new ApiError(
        'Secure browser coordination is unavailable.',
        'configuration',
        undefined,
        'COORDINATION_UNAVAILABLE',
      );
    return navigator.locks.request(
      'xelen-auth-cookie-operation',
      { mode: 'exclusive' },
      work,
    );
  }
  private clear(preserveRegistration = false) {
    const registrationId = preserveRegistration
      ? this.view.registrationId
      : undefined;
    if (!preserveRegistration) saveRegistrationId();
    this.token = undefined;
    this.csrf = undefined;
    this.expiresAt = 0;
    this.userId = undefined;
    this.flowVersion++;
    this.setupPromise = undefined;
    this.challenge = undefined;
    this.enrollment = undefined;
    this.recoveryCodes = [];
    void this.queries.cancelQueries();
    this.queries.removeQueries({
      predicate: (query) =>
        query.queryKey[0] === 'auth' ||
        query.queryKey[0] === 'tenant' ||
        query.meta?.protected === true,
    });
    this.queries.getMutationCache().clear();
    this.view = {
      generation: this.view.generation + 1,
      status: 'anonymous',
      email: '',
      resendAt: 0,
      hasEnrollment: false,
      hasRecoveryCodes: false,
      logoutPending: this.pendingLogout(),
      registrationId,
    };
    this.listeners.forEach((listener) => listener());
  }
  retainFlow() {
    if (this.flowLeaveTimer) clearTimeout(this.flowLeaveTimer);
    return () => {
      this.flowLeaveTimer = setTimeout(() => this.clearFlow(), 0);
    };
  }
  clearFlow() {
    this.flowVersion++;
    this.setupPromise = undefined;
    this.challenge = undefined;
    this.enrollment = undefined;
    this.recoveryCodes = [];
    this.update({
      flow: undefined,
      hasEnrollment: false,
      hasRecoveryCodes: false,
    });
  }
  setEmail(email: string, resendAfter = 0) {
    this.update({ email, resendAt: Date.now() + resendAfter * 1000 });
  }
  private async cookieOperation<T>(work: () => Promise<T>) {
    return this.locked(async () => {
      await this.ensureCsrf();
      return work();
    });
  }
  clearRegistration(expectedId?: string) {
    if (expectedId && this.view.registrationId !== expectedId) return;
    saveRegistrationId();
    this.update({ registrationId: undefined });
    this.queries.removeQueries({ queryKey: ['auth', 'registration'] });
  }
  async startRegistration(values: SignupValues) {
    await this.ensureAnonymous();
    const generation = this.generation();
    await this.cookieOperation(async () => {
      if (generation !== this.generation() || this.view.status !== 'anonymous')
        throw new ApiError(
          'Your session changed. Try again.',
          'http',
          409,
          'SESSION_EXISTS',
        );
      const result = await this.api.register(values);
      if (generation !== this.generation()) return;
      this.clearFlow();
      saveRegistrationId(result.registrationFlowId);
      this.update({ registrationId: result.registrationFlowId });
      this.setEmail(values.email, result.resendAfter ?? 0);
      this.broadcast('registration-changed');
    });
  }
  async resendEmail(email: string) {
    const generation = this.generation();
    await this.cookieOperation(async () => {
      const result = await this.api.resendEmail(
        email,
        this.view.registrationId,
      );
      if (generation !== this.generation()) return;
      this.setEmail(email, result.resendAfter ?? 0);
    });
  }
  claimRegistration(id: string) {
    if (this.claimPromise) return this.claimPromise;
    const generation = this.generation();
    this.claimPromise = this.cookieOperation(async () => {
      if (generation !== this.generation() || this.view.registrationId !== id)
        throw new ApiError(
          'Restart by signing in.',
          'http',
          401,
          'INVALID_REGISTRATION_FLOW',
        );
      const result = await this.api.claimRegistration(id);
      if (generation !== this.generation() || this.view.registrationId !== id)
        throw new ApiError(
          'Restart by signing in.',
          'http',
          401,
          'INVALID_REGISTRATION_FLOW',
        );
      this.clearRegistration(id);
      if (result.status === 'SIGN_IN_REQUIRED')
        return 'SIGN_IN_REQUIRED' as const;
      this.setChallenge(result);
      return 'MFA' as const;
    })
      .catch((error: unknown) => {
        // The server may have consumed the claim even if its response was lost.
        this.clearRegistration(id);
        throw error;
      })
      .finally(() => {
        this.claimPromise = undefined;
      });
    return this.claimPromise;
  }
  private setChallenge(challenge: Challenge) {
    this.flowVersion++;
    this.setupPromise = undefined;
    this.preloadWorkspaces();
    this.challenge = challenge;
    this.enrollment = undefined;
    this.update({
      flow: {
        status: challenge.status,
        availableMethods: challenge.availableMethods,
        unavailableMethods: challenge.unavailableMethods ?? [],
        expiresAt: Date.now() + challenge.expiresIn * 1000,
      },
      hasEnrollment: false,
    });
  }
  private flowToken() {
    if (
      !this.challenge ||
      !this.view.flow ||
      this.view.flow.expiresAt <= Date.now()
    ) {
      this.clearFlow();
      throw new ApiError(
        'Restart verification.',
        'http',
        401,
        'INVALID_CHALLENGE',
      );
    }
    return this.challenge.challengeToken;
  }
  async acceptAdminSetup(token: string, values: AdminSetupValues) {
    await this.ensureAnonymous();
    if (this.pendingLogout() || this.revoking)
      throw new ApiError(
        'Complete sign-out before continuing setup.',
        'http',
        409,
        'SIGN_OUT_REQUIRED',
      );
    const generation = this.generation();
    const version = this.flowVersion;
    await this.cookieOperation(async () => {
      if (generation !== this.generation() || this.view.status !== 'anonymous')
        throw new ApiError(
          'Your session changed. Try again.',
          'http',
          409,
          'SESSION_EXISTS',
        );
      if (this.pendingLogout() || this.revoking)
        throw new ApiError(
          'Complete sign-out before continuing setup.',
          'http',
          409,
          'SIGN_OUT_REQUIRED',
        );
      const result = await this.api.acceptAdminSetup(token, values);
      if (
        generation !== this.generation() ||
        version !== this.flowVersion ||
        this.token
      )
        throw new ApiError(
          'Your session changed. Reopen your invitation.',
          'http',
          409,
          'SESSION_EXISTS',
        );
      this.clearRegistration();
      this.setChallenge(result);
    });
  }
  async login(values: LoginValues) {
    await this.ensureAnonymous();
    const version = this.flowVersion;
    const generation = this.generation();
    const result = await this.api.login(values);
    if (
      generation !== this.generation() ||
      version !== this.flowVersion ||
      this.token
    )
      return;
    this.setEmail(values.email);
    this.setChallenge(result);
  }
  async verifyEmail(token: string) {
    const version = this.flowVersion;
    const generation = this.generation();
    const result = await this.api.verifyEmail(token);
    if (generation !== this.generation() || version !== this.flowVersion)
      return undefined;
    if (result.status === 'EMAIL_VERIFIED') this.broadcast('email-verified');
    else this.setChallenge(result);
    return result.status;
  }
  async selectMethod(method: Factor, phone?: string) {
    if (!this.view.flow?.availableMethods.includes(method))
      throw new ApiError(
        'This method is unavailable.',
        'http',
        503,
        'SMS_UNAVAILABLE',
      );
    const generation = this.generation();
    const version = this.flowVersion;
    const result = await this.api.challenge(this.flowToken(), method, phone);
    if (
      generation !== this.generation() ||
      version !== this.flowVersion ||
      !this.view.flow
    )
      return;
    this.enrollment = undefined;
    this.update({
      hasEnrollment: false,
      flow: {
        ...this.view.flow,
        method,
        ...(result.maskedDestination
          ? { maskedDestination: result.maskedDestination }
          : {}),
        resendAt: Date.now() + (result.resendAfter ?? 0) * 1000,
      },
    });
  }
  setupEnrollment() {
    if (this.enrollment) return Promise.resolve();
    if (this.setupPromise) return this.setupPromise;
    const generation = this.generation();
    const version = this.flowVersion;
    const pending = this.api
      .setup(this.flowToken())
      .then((result) => {
        if (
          generation !== this.generation() ||
          version !== this.flowVersion ||
          !this.view.flow
        )
          return;
        this.enrollment = result;
        this.update({
          hasEnrollment: true,
          flow: {
            ...this.view.flow,
            method: 'TOTP',
            expiresAt: Math.min(
              this.view.flow.expiresAt,
              Date.now() + result.expiresIn * 1000,
            ),
          },
        });
      })
      .finally(() => {
        if (this.setupPromise === pending) this.setupPromise = undefined;
      });
    this.setupPromise = pending;
    return pending;
  }
  getEnrollment() {
    return this.enrollment;
  }
  getRecoveryCodes() {
    return this.recoveryCodes;
  }
  acknowledgeRecoveryCodes() {
    this.recoveryCodes = [];
    this.update({ hasRecoveryCodes: false });
  }
  private async ensureCsrf() {
    if (!this.getCsrfToken()) this.csrf = (await this.api.csrf()).csrfToken;
  }
  async verify(code: string) {
    const generation = this.generation();
    await this.locked(async () => {
      if (generation !== this.generation()) return;
      await this.ensureCsrf();
      const result = await this.api.verify(
        this.flowToken(),
        code,
        this.view.flow?.status === 'MFA_ENROLLMENT_REQUIRED' &&
          this.view.flow.method === 'TOTP',
      );
      if (generation !== this.generation()) {
        return;
      }
      this.clear();
      this.token = result.accessToken;
      this.csrf = result.csrfToken;
      this.expiresAt = Date.now() + result.expiresIn * 1000;
      this.recoveryCodes = result.recoveryCodes ?? [];
      this.setLogoutPending(false);
      this.update({
        status: 'ready',
        hasRecoveryCodes: this.recoveryCodes.length > 0,
      });
      this.broadcast('session-changed');
    });
  }
  async resendSms() {
    const generation = this.generation();
    const result = await this.api.resend(this.flowToken());
    if (generation === this.generation() && this.view.flow)
      this.update({
        flow: {
          ...this.view.flow,
          resendAt: Date.now() + (result.resendAfter ?? 0) * 1000,
        },
      });
  }
  refresh = () => {
    if (this.refreshPromise) return this.refreshPromise;
    const generation = this.generation();
    const wasAuthenticated = Boolean(this.token);
    this.refreshPromise = this.locked(async () => {
      if (generation !== this.generation() || this.pendingLogout())
        throw new ApiError(
          'Sign in again.',
          'http',
          401,
          'AUTHENTICATION_REQUIRED',
        );
      await this.ensureCsrf();
      const result = await this.api.refresh();
      if (generation !== this.generation() || this.pendingLogout()) return;
      this.token = result.accessToken;
      this.csrf = result.csrfToken;
      this.expiresAt = Date.now() + result.expiresIn * 1000;
      this.clearRegistration();
      this.update({ status: 'ready', error: undefined });
    })
      .catch((error: unknown) => {
        if (generation === this.generation()) {
          const value = toApiError(error);
          if (value.status === 401 || value.status === 403) {
            this.clear(!wasAuthenticated);
            if (wasAuthenticated)
              this.update({
                error: new ApiError(
                  'Please sign in again.',
                  'http',
                  401,
                  'AUTHENTICATION_REQUIRED',
                ),
              });
          } else this.update({ status: 'error', error: value });
        }
        throw toApiError(error);
      })
      .finally(() => {
        this.refreshPromise = undefined;
      });
    return this.refreshPromise;
  };
  restore() {
    if (this.restorePromise) return this.restorePromise;
    if (this.pendingLogout()) {
      this.update({ status: 'anonymous', logoutPending: true });
      return Promise.resolve();
    }
    this.update({ status: 'restoring', error: undefined });
    this.restorePromise = this.refresh()
      .catch(() => undefined)
      .finally(() => {
        this.restorePromise = undefined;
      });
    return this.restorePromise;
  }
  /** Public forms can render immediately; credential submissions still wait for verified session state. */
  private async ensureAnonymous() {
    if (this.view.status === 'restoring')
      await (this.restorePromise ?? this.restore());
    if (this.view.status === 'error')
      throw (
        this.view.error ??
        new ApiError('Session restoration failed. Try again.', 'network')
      );
    if (this.view.status !== 'anonymous')
      throw new ApiError(
        'You are already signed in.',
        'http',
        409,
        'SESSION_EXISTS',
      );
  }
  private clearProtectedData() {
    const protectedQuery = (query: {
      queryKey: readonly unknown[];
      meta?: Record<string, unknown> | undefined;
    }) =>
      query.queryKey[0] === 'tenant' ||
      (query.meta?.protected === true && query.queryKey[0] !== 'auth');
    void this.queries.cancelQueries({ predicate: protectedQuery });
    this.queries.removeQueries({ predicate: protectedQuery });
    this.queries.getMutationCache().clear();
  }
  identity(user: CurrentUser) {
    if (this.userId && this.userId !== user.id) this.clearProtectedData();
    this.userId = user.id;
    if (
      this.view.activeTenant &&
      !user.memberships.some((item) => item.tenantId === this.view.activeTenant)
    ) {
      this.clearProtectedData();
      this.update({ activeTenant: undefined });
    }
  }
  selectTenant(tenantId: string, user: CurrentUser) {
    if (!user.memberships.some((item) => item.tenantId === tenantId))
      throw new ApiError('Unauthorized merchant.', 'http', 403, 'FORBIDDEN');
    if (this.view.activeTenant === tenantId) return;
    this.clearProtectedData();
    this.update({ activeTenant: tenantId });
  }
  expire = () => {
    this.clear();
    this.update({
      error: new ApiError(
        'Please sign in again.',
        'http',
        401,
        'AUTHENTICATION_REQUIRED',
      ),
    });
    this.broadcast('logout');
  };
  retryLogout() {
    let all = false;
    try {
      all = localStorage.getItem(logoutKey) === 'all';
    } catch {
      /* no storage */
    }
    return this.logout(all);
  }
  async logout(all = false) {
    const currentToken = this.token;
    const currentExpiry = this.expiresAt;
    this.setLogoutPending(true, all);
    this.clear();
    this.broadcast('logout');
    try {
      await this.locked(async () => {
        await this.ensureCsrf();
        // Cookies may have switched identity in another tab. Revoke the current cookie session,
        // using refresh only privately; never restore the signed-out UI.
        try {
          const result = await this.api.refresh();
          this.token = result.accessToken;
          this.csrf = result.csrfToken;
        } catch (error) {
          if (toApiError(error).status !== 401) throw error;
          if (!currentToken || currentExpiry <= Date.now()) return;
          this.token = currentToken;
        }
        this.revoking = true;
        await this.api.logout(all);
      });
      this.setLogoutPending(false);
    } catch (error) {
      this.update({ error: toApiError(error), logoutPending: true });
      throw error;
    } finally {
      this.revoking = false;
      this.token = undefined;
      this.csrf = undefined;
      this.expiresAt = 0;
    }
  }
  passwordChanged() {
    this.setLogoutPending(false);
    this.clear();
    this.broadcast('logout');
  }
}

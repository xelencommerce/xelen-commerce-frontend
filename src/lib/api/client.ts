import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { ApiError, toApiError } from './api-error';
declare module 'axios' {
  interface AxiosRequestConfig {
    authRequired?: boolean;
    authRetried?: boolean;
    authGeneration?: number;
  }
}
export interface AuthenticationTransport {
  getAccessToken(): string | undefined;
  getCsrfToken(): string | undefined;
  refresh(): Promise<void>;
  generation(): number;
  expire?(): void;
}
const transports = new WeakMap<AxiosInstance, AuthenticationTransport>();
export function createApiClient(baseURL: string | undefined) {
  const client = axios.create({
    timeout: 15_000,
    withCredentials: true,
    ...(baseURL ? { baseURL } : {}),
  });
  client.interceptors.request.use((config) => {
    if (!baseURL)
      throw new ApiError(
        'Configure VITE_API_BASE_URL before making API requests.',
        'configuration',
      );
    const origin =
      typeof location === 'undefined' ? 'http://localhost' : location.origin;
    const base = new URL(baseURL, origin);
    const url = config.url ?? '';
    const target = new URL(
      url.startsWith('//') || /^[a-z][a-z\d+.-]*:/i.test(url)
        ? url
        : url.replace(/^\//, ''),
      base.href.replace(/\/$/, '') + '/',
    );
    if (
      target.origin !== base.origin ||
      (!target.pathname.startsWith(base.pathname.replace(/\/$/, '') + '/') &&
        target.pathname !== base.pathname)
    )
      throw new ApiError(
        'Requests must use the configured API destination.',
        'configuration',
      );
    const transport = transports.get(client);
    if (transport) {
      config.authGeneration ??= transport.generation();
      if (config.authRequired) {
        const token = transport.getAccessToken();
        if (token) config.headers.set('Authorization', `Bearer ${token}`);
        else config.headers.delete('Authorization');
      }
      if (!['get', 'head', 'options'].includes(config.method ?? 'get')) {
        const csrf = transport.getCsrfToken();
        if (csrf) config.headers.set('X-CSRF-Token', csrf);
      }
    }
    return config;
  });
  client.interceptors.response.use(
    (value) => value,
    async (error: unknown) => {
      const config = axios.isAxiosError(error) ? error.config : undefined;
      const transport = transports.get(client);
      if (
        transport &&
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        config?.authRequired &&
        !config.authRetried
      ) {
        const generation = config.authGeneration;
        if (generation !== transport.generation())
          throw new ApiError(
            'Your session changed. Sign in again.',
            'http',
            401,
            'AUTHENTICATION_REQUIRED',
          );
        const currentToken = transport.getAccessToken();
        // A delayed 401 may belong to the token another request already replaced.
        if (
          !currentToken ||
          config.headers.get('Authorization') === `Bearer ${currentToken}`
        )
          await transport.refresh();
        if (generation !== transport.generation())
          throw new ApiError(
            'Your session changed. Sign in again.',
            'http',
            401,
            'AUTHENTICATION_REQUIRED',
          );
        config.authRetried = true;
        return client.request(config);
      }
      if (
        transport &&
        config?.authRequired &&
        config.authRetried &&
        config.authGeneration === transport.generation() &&
        axios.isAxiosError(error) &&
        error.response?.status === 401
      )
        transport.expire?.();
      throw toApiError(error);
    },
  );
  return client;
}
/** Shared HTTP mechanics receive an adapter; they never import auth internals. */
export function installAuthenticationTransport(
  client: AxiosInstance,
  transport: AuthenticationTransport,
) {
  transports.set(client, transport);
  return () => {
    if (transports.get(client) === transport) transports.delete(client);
  };
}
export async function apiData<T>(
  client: AxiosInstance,
  config: AxiosRequestConfig,
  parse: (value: unknown) => T,
): Promise<T> {
  try {
    const response = await client.request<unknown>(config);
    const value = response.data;
    if (
      !value ||
      typeof value !== 'object' ||
      !('success' in value) ||
      value.success !== true ||
      !('data' in value)
    )
      throw new ApiError(
        'The server returned an unexpected response.',
        'unknown',
      );
    return parse(value.data);
  } catch (error) {
    throw toApiError(error);
  }
}
export const apiClient = createApiClient(env.apiBaseUrl);

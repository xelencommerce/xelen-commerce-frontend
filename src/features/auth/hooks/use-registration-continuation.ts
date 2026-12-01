import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { focusManager, onlineManager, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { routes } from '@/constants/routes';
import { toApiError } from '@/lib/api/api-error';
import { authKeys } from '../types/api';
import { authApi } from '../services/auth-api';
import { useAuth } from './use-auth';
import { useAuthAction } from './use-auth-action';

const subscribeFocus = (notify: () => void) => focusManager.subscribe(notify);
const subscribeOnline = (notify: () => void) => onlineManager.subscribe(notify);
const isFocused = () => focusManager.isFocused();
const isOnline = () => onlineManager.isOnline();

/** Poll only cookie-authorized progress. MFA material is never placed in a query cache. */
export function useRegistrationContinuation(enabled: boolean) {
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const focused = useSyncExternalStore(subscribeFocus, isFocused);
  const online = useSyncExternalStore(subscribeOnline, isOnline);
  const [claimTerminal, setTerminal] = useState<string>();
  const attempted = useRef<string | undefined>(undefined);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const id = enabled ? snapshot.registrationId : undefined;
  const status = useQuery({
    queryKey: authKeys.registration(id),
    queryFn: ({ signal }) => authApi.registrationStatus(id!, signal),
    enabled: (query) =>
      enabled &&
      Boolean(id) &&
      snapshot.status === 'anonymous' &&
      focused &&
      online &&
      !claimTerminal &&
      !stopped(query.state.data?.status, query.state.error),
    refetchInterval: (query) =>
      stopped(query.state.data?.status, query.state.error) ||
      (query.state.data && query.state.data.status !== 'PENDING')
        ? false
        : Math.max(
            3000,
            (toApiError(query.state.error).retryAfter ?? 0) * 1000,
          ),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    retry: false,
    gcTime: 0,
    staleTime: 0,
  });
  const claim = useAuthAction<string>(async (flowId) => {
    const result = await session.claimRegistration(flowId);
    if (!mounted.current) {
      session.clearFlow();
      return;
    }
    if (result === 'MFA')
      await navigate(routes.signupVerification, { replace: true });
    else setTerminal('Email verified. Sign in to continue securely.');
  });
  const failure = status.error ? toApiError(status.error) : undefined;
  const terminal = enabled
    ? (claimTerminal ??
      (stopped(status.data?.status, status.error)
        ? 'This signup continuation has expired, was already used, or is unavailable. Sign in to continue.'
        : undefined))
    : undefined;
  useEffect(() => {
    if (!enabled || !id || terminal) return;
    const data = status.data;
    if (status.error) return;
    if (data?.email && snapshot.email !== data.email)
      session.setEmail(data.email, data.resendAfter ?? 0);
    if (
      data?.status === 'VERIFIED' &&
      focused &&
      online &&
      attempted.current !== id
    ) {
      attempted.current = id;
      void claim.run(id).then((success) => {
        if (!success && mounted.current)
          setTerminal(
            'The continuation could not be completed. Sign in to continue safely.',
          );
      });
    }
  }, [
    enabled,
    id,
    terminal,
    status.data,
    status.error,
    snapshot.email,
    focused,
    online,
    session,
    claim,
  ]);
  return {
    terminal,
    error: enabled ? (claim.error ?? failure) : undefined,
    pending: claim.pending,
    monitoring: enabled && Boolean(id) && !terminal,
  };
}
function stopped(status?: string, error?: unknown) {
  return (
    status === 'EXPIRED' ||
    status === 'CLAIMED' ||
    (error != null &&
      [401, 403, 404, 410].includes(toApiError(error).status ?? 0))
  );
}

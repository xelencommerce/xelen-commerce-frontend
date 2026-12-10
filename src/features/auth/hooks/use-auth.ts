import { useContext, useEffect, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AuthContext } from '../lib/auth-context';
import { authApi } from '../services/auth-api';
import { authKeys } from '../types/api';
export function useAuth() {
  const session = useContext(AuthContext);
  if (!session) throw new Error('Authentication requires AuthProvider.');
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const me = useQuery({
    queryKey: authKeys.me(snapshot.generation),
    queryFn: ({ signal }) => authApi.me(signal),
    enabled: snapshot.status === 'ready',
    retry: false,
    staleTime: 30_000,
    gcTime: 0,
    meta: { protected: true },
  });
  useEffect(() => {
    if (me.data && snapshot.status === 'ready') session.identity(me.data);
  }, [session, me.data, snapshot.status]);
  useEffect(() => {
    const until = me.data?.stagingReview?.expiresAt;
    if (!until || snapshot.status !== 'ready') return;
    const remaining = Date.parse(until) - Date.now();
    const expire = () => {
      if (session.getSnapshot().status === 'ready') session.expire();
    };
    if (remaining <= 0) {
      expire();
      return;
    }
    const timer = window.setTimeout(expire, Math.min(remaining, 86400000));
    return () => window.clearTimeout(timer);
  }, [session, me.data?.stagingReview?.expiresAt, snapshot.status]);
  return {
    session,
    snapshot,
    user: snapshot.status === 'ready' ? me.data : undefined,
    me,
  };
}

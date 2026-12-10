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
  return {
    session,
    snapshot,
    user: snapshot.status === 'ready' ? me.data : undefined,
    me,
  };
}

import { useEffect, useState, type PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient, installAuthenticationTransport } from '@/lib/api/client';
import { AuthContext } from '../lib/auth-context';
import { AuthSession } from '../lib/auth-session';
export function AuthProvider({
  children,
  preloadWorkspaces,
}: PropsWithChildren<{ preloadWorkspaces?: () => void }>) {
  const queries = useQueryClient();
  const [session] = useState(
    () => new AuthSession(queries, undefined, preloadWorkspaces),
  );
  useEffect(() => {
    const removeTransport = installAuthenticationTransport(apiClient, session);
    const disconnect = session.connect();
    void session.restore();
    return () => {
      disconnect();
      removeTransport();
    };
  }, [session]);
  return <AuthContext value={session}>{children}</AuthContext>;
}

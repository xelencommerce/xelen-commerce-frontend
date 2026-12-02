import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AuthProvider } from '@/features/auth/session';
import { createQueryClient } from '@/lib/query/query-client';
import { AppActivityProvider } from '@/components/feedback/AppActivityProvider';
let workspacePreload: Promise<unknown> | undefined;
function preloadWorkspaces() {
  // Load code alongside MFA, never protected API data or preview fixtures.
  workspacePreload ??= Promise.all([
    import('@/features/admin'),
    import('@/features/merchant'),
  ]).catch(() => undefined);
}

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AppActivityProvider>
        <AuthProvider preloadWorkspaces={preloadWorkspaces}>
          {children}
        </AuthProvider>
      </AppActivityProvider>
    </QueryClientProvider>
  );
}

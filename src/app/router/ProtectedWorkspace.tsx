import { Outlet } from 'react-router';
import { RequireRole } from '@/features/auth/session';
export function ProtectedWorkspace({ area }: { area: 'admin' | 'merchant' }) {
  return (
    <RequireRole area={area}>
      <Outlet />
    </RequireRole>
  );
}

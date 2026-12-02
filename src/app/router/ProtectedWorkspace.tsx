import { Outlet } from 'react-router';
import { MerchantLayout } from '@/components/layout/MerchantLayout';
import { RequireRole, SessionControls, useAuth } from '@/features/auth/session';
import { routes } from '@/constants/routes';
export function ProtectedWorkspace({ area }: { area: 'admin' | 'merchant' }) {
  const { user } = useAuth();
  const navigation = [
    ...(user?.roles.includes('SUPER_ADMIN') && user.mfaMethod === 'TOTP'
      ? [{ to: routes.admin, label: 'Super Admin' }]
      : []),
    ...(user?.memberships.length
      ? [{ to: routes.merchant, label: 'Merchant' }]
      : []),
  ];
  if (area === 'admin')
    return (
      <RequireRole area="admin">
        <Outlet />
      </RequireRole>
    );
  const Layout = MerchantLayout;
  return (
    <RequireRole area={area}>
      <Layout navigation={navigation} actions={<SessionControls />} />
    </RequireRole>
  );
}

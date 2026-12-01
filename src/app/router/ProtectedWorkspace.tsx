import { AdminLayout } from '@/components/layout/AdminLayout';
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
  const Layout = area === 'admin' ? AdminLayout : MerchantLayout;
  return (
    <RequireRole area={area}>
      <Layout navigation={navigation} actions={<SessionControls />} />
    </RequireRole>
  );
}

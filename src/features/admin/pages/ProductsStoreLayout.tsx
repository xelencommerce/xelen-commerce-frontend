import { Outlet, useSearchParams } from 'react-router';
import { useAuth } from '@/features/auth';
import { AdminShell } from '../components/AdminShell';
import { storeMerchants } from '../data/products-store';
import { StoreProvider } from '../components/products/StoreProvider';
import '../styles/payments.css';
import '../styles/products-store.css';
export function ProductsStoreLayout() {
  const [params] = useSearchParams();
  const { user, snapshot } = useAuth();
  const merchant =
    storeMerchants.find((item) => item.id === params.get('store')) ??
    storeMerchants[0]!;
  return (
    <StoreProvider
      key={user!.id + ':' + snapshot.generation + ':' + merchant.id}
      merchant={merchant}
    >
      <AdminShell className="admin-payments admin-store ap-report-detail">
        {(actions) => <Outlet context={actions} />}
      </AdminShell>
    </StoreProvider>
  );
}

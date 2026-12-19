import { useEffect } from 'react';
import { AdminShell } from '../components/AdminShell';
import { SubscriptionsWorkspace } from '../components/subscriptions/SubscriptionWorkspace';
import '../styles/payments.css';
import '../styles/products-store.css';
export function SubscriptionsPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'Subscription Management | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <AdminShell className="admin-payments admin-store admin-subscriptions ap-report-detail">
      {(actions) => <SubscriptionsWorkspace actions={actions} />}
    </AdminShell>
  );
}

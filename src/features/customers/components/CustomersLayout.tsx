import { useState, type PropsWithChildren } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '@/features/auth';
import { MerchantShell } from '@/features/merchant';
import {
  customerFixtures,
  initialSegments,
  referenceNotes,
} from '../data/customer-fixtures';
import { CustomerContext } from '../lib/customer-context';
import type { CustomerNote } from '../types/customer';
import '../styles/customers.css';
function CustomerProvider({ children }: PropsWithChildren) {
  const [customers, setCustomers] = useState(() =>
    customerFixtures.map((customer) => ({
      ...customer,
      segments: [...customer.segments],
    })),
  );
  const [segments, setSegments] = useState(initialSegments);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [notes, setNotes] = useState<Record<string, CustomerNote[]>>({
    'CUS-10482': referenceNotes,
  });
  return (
    <CustomerContext
      value={{
        customers,
        segments,
        setSegments,
        selected,
        setSelected,
        notes,
        applyTag: (ids, tag) => {
          const chosen = new Set(ids);
          setCustomers((current) =>
            current.map((customer) =>
              chosen.has(customer.id)
                ? {
                    ...customer,
                    segments: [
                      tag,
                      ...customer.segments.filter((value) => value !== tag),
                    ],
                  }
                : customer,
            ),
          );
        },
        addNote: (id, note) =>
          setNotes((current) => ({
            ...current,
            [id]: [note, ...(current[id] ?? [])],
          })),
      }}
    >
      {children}
    </CustomerContext>
  );
}
export function CustomersLayout({ readOnly = false }: { readOnly?: boolean }) {
  const { user, snapshot } = useAuth();
  return (
    <CustomerProvider
      key={`${user!.id}:${snapshot.activeTenant ?? ''}:${snapshot.generation}:${readOnly}`}
    >
      <MerchantShell readOnly={readOnly}>
        {({ onMenu, onAction }) => (
          <>
            {readOnly && (
              <p className="customer-operator-notice">
                Operator read view · fixed sample customers. No merchant account
                is being accessed.
              </p>
            )}
            <Outlet
              context={{
                onMenu,
                onAction,
                readOnly,
                basePath: readOnly
                  ? '/admin/merchant-dashboard/customers'
                  : '/merchant/customers',
              }}
            />
          </>
        )}
      </MerchantShell>
    </CustomerProvider>
  );
}
export function OperatorCustomersLayout() {
  return <CustomersLayout readOnly />;
}

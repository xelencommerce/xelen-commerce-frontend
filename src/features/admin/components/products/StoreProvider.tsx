import { useState, type PropsWithChildren } from 'react';
import { useAuth } from '@/features/auth';
import type { StoreSegment } from '../../types/products-store';
import type { StoreCustomerNote } from '../../lib/store-context';
import { StoreContext } from '../../lib/store-context';
import type {
  StockAdjustment,
  StockHistoryRow,
  StoreMerchant,
} from '../../types/products-store';
export function StoreProvider({
  merchant,
  children,
}: PropsWithChildren<{ merchant: StoreMerchant }>) {
  const { user } = useAuth();
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [stock, setStock] = useState<Record<string, StockAdjustment>>({});
  const [history, setHistory] = useState<Record<string, StockHistoryRow[]>>({});
  const [notice, setNotice] = useState('');
  const [segments, setSegments] = useState<StoreSegment[]>([]);
  const [customerNotes, setCustomerNotes] = useState<
    Record<string, StoreCustomerNote[]>
  >({});
  const [returnDecisions, setDecisions] = useState<Record<string, string>>({});
  return (
    <StoreContext
      value={{
        merchant,
        segments,
        setSegments,
        customerNotes,
        returnDecisions,
        addCustomerNote: (id, text) => {
          setCustomerNotes((old) => ({
            ...old,
            [id]: [
              {
                id: crypto.randomUUID(),
                text,
                author: user!.email,
                date: new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: '2-digit',
                  year: 'numeric',
                  timeZone: 'UTC',
                }),
              },
              ...(old[id] ?? []),
            ],
          }));
          setNotice(
            'Sample note added locally. Nothing was saved to the server.',
          );
        },
        decideReturn: (id, status) => {
          setDecisions((old) => ({ ...old, [id]: status }));
          setNotice(
            'Sample return ' +
              status.toLowerCase() +
              ' locally. No refund, shipping label or customer notification was issued.',
          );
        },
        removed,
        stock,
        history,
        notice,
        setNotice,
        remove: (row) => {
          setRemoved((old) => new Set([...old, row.kind + ':' + row.id]));
          setNotice(
            'Sample row removed locally. No product, order or return was deleted from a database.',
          );
        },
        adjust: (row, value) => {
          setStock((old) => ({ ...old, [row.id]: value }));
          setHistory((old) => ({
            ...old,
            [row.id]: [
              {
                date: new Date().toISOString().slice(0, 10),
                adjustment: 'Adjustment',
                change:
                  value.current - (stock[row.id]?.current ?? row.stock ?? 0),
                total: value.current,
                actor: user!.email,
                reason: value.reason,
              },
              ...(old[row.id] ?? []),
            ],
          }));
          setNotice(
            'Sample stock adjusted locally. No warehouse inventory or database records were changed.',
          );
        },
      }}
    >
      {children}
    </StoreContext>
  );
}

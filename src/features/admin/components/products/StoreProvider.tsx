import { useState, type PropsWithChildren } from 'react';
import { useAuth } from '@/features/auth';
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
  return (
    <StoreContext
      value={{
        merchant,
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

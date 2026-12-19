import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { storeSampleRows } from '../data/products-store';
import { storeTableConfig } from '../data/store-tables';
import { useStore } from '../lib/store-context';
import { readStoreFilters, stockLevel } from '../lib/products-store';
import type { StoreSection, StoreSort } from '../types/products-store';
export function useStoreQuery(section: StoreSection) {
  const [params, setParams] = useSearchParams();
  const { merchant, removed, stock, returnDecisions } = useStore();
  const reference = useMemo(
    () => storeSampleRows(section, merchant),
    [section, merchant],
  );
  const rows = useMemo(
    () =>
      reference
        .filter((row) => !removed.has(row.kind + ':' + row.id))
        .map((row) => {
          if (section === 'returns' && returnDecisions[row.id])
            return { ...row, status: returnDecisions[row.id]! };
          const change = stock[row.id];
          if (section !== 'inventory' || !change) return row;
          const next = {
            ...row,
            stock: change.current,
            reserved: change.reserved,
            available: change.current - change.reserved,
          };
          return { ...next, status: stockLevel(next) };
        }),
    [reference, removed, stock, section, returnDecisions],
  );
  const key = storeTableConfig[section].columns.find(
    (col) => col.sort && col.key === params.get('sort'),
  )?.key;
  const sort: StoreSort | null = key
    ? { key, direction: params.get('direction') === 'desc' ? 'desc' : 'asc' }
    : null;
  function change(values: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    if (!('page' in values)) next.delete('page');
    setParams(next);
  }
  const size = [10, 25, 50].includes(Number(params.get('size')))
    ? Number(params.get('size'))
    : 10;
  return {
    params,
    change,
    rows,
    sort,
    size,
    filters: readStoreFilters(params),
    query: params.get('q') ?? '',
    pageFor: (count: number) =>
      Math.min(
        Math.max(1, Math.floor(Number(params.get('page')) || 1)),
        Math.max(1, Math.ceil(count / size)),
      ),
  };
}

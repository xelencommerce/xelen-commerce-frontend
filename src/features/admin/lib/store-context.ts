import { createContext, useContext } from 'react';
import type {
  StockAdjustment,
  StockHistoryRow,
  StoreMerchant,
  StoreRow,
} from '../types/products-store';
export type StoreState = {
  merchant: StoreMerchant;
  removed: Set<string>;
  stock: Record<string, StockAdjustment>;
  history: Record<string, StockHistoryRow[]>;
  notice: string;
  setNotice: (message: string) => void;
  remove: (row: StoreRow) => void;
  adjust: (row: StoreRow, value: StockAdjustment) => void;
};
export const StoreContext = createContext<StoreState | null>(null);
export function useStore() {
  const value = useContext(StoreContext);
  if (!value)
    throw new Error('Products require the authorized store workspace.');
  return value;
}

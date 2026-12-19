import type { StoreSegment } from '../types/products-store';
import { createContext, useContext } from 'react';
import type {
  StockAdjustment,
  StockHistoryRow,
  StoreMerchant,
  StoreRow,
} from '../types/products-store';
export type StoreCustomerNote = {
  id: string;
  text: string;
  author: string;
  date: string;
};
export type StoreState = {
  segments: StoreSegment[];
  setSegments: (value: StoreSegment[]) => void;
  customerNotes: Record<string, StoreCustomerNote[]>;
  addCustomerNote: (id: string, text: string) => void;
  returnDecisions: Record<string, string>;
  decideReturn: (id: string, status: 'Approved' | 'Rejected') => void;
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

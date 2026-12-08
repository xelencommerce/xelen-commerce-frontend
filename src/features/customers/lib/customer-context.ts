import { createContext, useContext } from 'react';
import type {
  Customer,
  CustomerNote,
  CustomerSegment,
} from '../types/customer';
export type CustomerState = {
  customers: Customer[];
  segments: CustomerSegment[];
  notes: Record<string, CustomerNote[]>;
  selected: Set<string>;
  setSelected: (selected: Set<string>) => void;
  setSegments: (segments: CustomerSegment[]) => void;
  applyTag: (ids: string[], tag: string) => void;
  addNote: (id: string, note: CustomerNote) => void;
};
export const CustomerContext = createContext<CustomerState | null>(null);
export function useCustomers() {
  const context = useContext(CustomerContext);
  if (!context)
    throw new Error(
      'Customer components require the authorized customer workspace.',
    );
  return context;
}

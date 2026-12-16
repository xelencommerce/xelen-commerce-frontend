import { useEffect, useState } from 'react';
import type { PaymentQueryRow } from '../types/payments';
export function usePaymentPrint<T = PaymentQueryRow & { kind: string }>() {
  const [printRecord, setPrintRecord] = useState<T | null>(null);
  useEffect(() => {
    if (!printRecord) return;
    const timer = setTimeout(() => window.print(), 0);
    const finish = () => setPrintRecord(null);
    window.addEventListener('afterprint', finish);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', finish);
    };
  }, [printRecord]);
  return { printRecord, setPrintRecord };
}

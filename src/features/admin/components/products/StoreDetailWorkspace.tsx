import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { Download, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StoreHeader } from './StoreHeader';
import { StoreNotice } from './StoreNotice';
import { ProductDetails } from './ProductDetails';
import { StoreOrderDetails } from './StoreOrderDetails';
import { StockAdjustmentDialog } from './StockAdjustmentDialog';
import { useStoreQuery } from '../../hooks/use-store-query';
import { usePaymentPrint } from '../../hooks/use-payment-print';
import { useStore } from '../../lib/store-context';
import { downloadSampleCsv } from '../../lib/payments';
import { storeOrderCsv } from '../../lib/store-order-export';
import type { StoreRow } from '../../types/products-store';
export function StoreDetailWorkspace({
  section,
  id,
}: {
  section: 'catalogue' | 'inventory' | 'orders';
  id: string;
}) {
  const state = useStoreQuery(section);
  const { merchant, adjust, setNotice } = useStore();
  const row = state.rows.find((item) => item.id === id);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { printRecord, setPrintRecord } = usePaymentPrint<StoreRow>();
  const back = new URLSearchParams(state.params);
  back.set('tab', section);
  back.delete('variant');
  const backTo = '/admin/products-store?' + back.toString();
  const variant = ['Black', 'White', 'Gray', 'Blue', 'Orange'].includes(
    state.params.get('variant') ?? '',
  )
    ? state.params.get('variant')!
    : 'Black';
  const exportOrder = () => {
    if (!row) return;
    downloadSampleCsv(
      storeOrderCsv(row, merchant.name),
      `zellen-sample-${row.id}.csv`,
    );
    setNotice(
      'Sample order exported locally. No customer or payment database was accessed.',
    );
  };
  return (
    <>
      <StoreHeader
        title={
          section === 'catalogue'
            ? 'Product Details'
            : section === 'inventory'
              ? 'Inventory Details'
              : 'Order ' + id
        }
        backTo={backTo}
        backLabel={section === 'catalogue' ? 'products' : section}
        merchant={section !== 'orders'}
        notifications={section !== 'orders'}
      >
        {section === 'inventory' && row && (
          <Button
            className="ap-button ap-primary ps-adjust-button"
            disabled={
              row.isReference && row.id === 'WBH-001' && variant !== 'Black'
            }
            onClick={() => setOpen(true)}
          >
            Adjust Amount
          </Button>
        )}
        {section === 'orders' && row && (
          <>
            <Button
              className="ap-button ps-export"
              variant="secondary"
              onClick={exportOrder}
            >
              <Download size={20} />
              Export CSV
            </Button>
            <Button
              className="ap-button ps-export"
              variant="secondary"
              onClick={() => {
                setPrintRecord(row);
                setNotice(
                  'Use print / Save as PDF for this labelled sample order.',
                );
              }}
            >
              <FileText size={20} />
              Export PDF
            </Button>
          </>
        )}
      </StoreHeader>
      <StoreNotice />
      {row ? (
        section === 'orders' ? (
          <StoreOrderDetails row={row} />
        ) : (
          <ProductDetails
            key={row.id}
            row={row}
            variant={variant}
            onVariant={(variant) => state.change({ variant })}
          />
        )
      ) : (
        <section className="dashboard-card ap-empty">
          <h2>Record not found</h2>
          <p>This record is not part of the selected store’s sample data.</p>
          <Link to={backTo}>Return to {section}</Link>
        </section>
      )}
      {row && open && (
        <StockAdjustmentDialog
          row={row}
          onClose={close}
          onSave={(value) => {
            adjust(row, value);
            close();
          }}
        />
      )}
      {printRecord && (
        <section className="ap-print-only ps-print">
          <h1>Order {printRecord.id}</h1>
          <p>
            Sample data · {merchant.name}. No real financial statement,
            fulfilment or payment record.
          </p>
          <StoreOrderDetails row={printRecord} />
        </section>
      )}
    </>
  );
}

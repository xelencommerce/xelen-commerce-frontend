import { useSearchParams } from 'react-router';
import { extendedReportTables } from '../../data/extended-payment-reports';
import { reportTableConfig } from '../../data/report-table-config';
import type { ReportRow, ReportTableId } from '../../types/payment-reports';
import { paymentDate, paymentMoney } from '../../lib/payments';
import { PaymentDataTable, type PaymentColumn } from './PaymentDataTable';
import { PaymentBadge, PaymentPagination } from './PaymentControls';
import { DetailCard } from './PaymentDetailPrimitives';
export function ReportTable({
  table,
  merchant = '',
  print = false,
  sections,
}: {
  table: ReportTableId;
  merchant?: string;
  print?: boolean;
  sections?: string[] | undefined;
}) {
  const [params, setParams] = useSearchParams();
  const config = reportTableConfig[table];
  const pageKey = table + 'Page',
    sizeKey = table + 'Size';
  const size = [5, 10, 25, 50].includes(Number(params.get(sizeKey)))
    ? Number(params.get(sizeKey))
    : config.size;
  const rows = extendedReportTables[table].filter(
    (row) => !merchant || row.merchant === merchant,
  );
  const page = Math.min(
    Math.max(1, Math.floor(Number(params.get(pageKey)) || 1)),
    Math.max(1, Math.ceil(rows.length / size)),
  );
  const configs = config.columns.filter((col) => {
    if (table !== 'profitability' || !sections) return true;
    if (col.key === 'grossCents') return sections.includes('gross');
    if (['platformFeeCents', 'processingFeeCents', 'margin'].includes(col.key))
      return sections.includes('fees');
    if (col.key === 'netCents') return sections.includes('net');
    return true;
  });
  const columns: PaymentColumn<ReportRow>[] = configs.map((col) => ({
    ...col,
    mono: col.mono || col.format === 'money',
    render: (row) => {
      const value = row[col.key];
      if (value === undefined) return '—';
      if (col.format === 'money') return paymentMoney(Number(value));
      if (col.format === 'badge') return <PaymentBadge status={row.status!} />;
      if (col.format === 'growth')
        return (
          <span className="ap-kpi-tag" data-tone="positive">
            {value}
          </span>
        );
      return col.key === 'date' ? paymentDate(String(value)) : String(value);
    },
  }));
  function change(key: string, value: number) {
    const next = new URLSearchParams(params);
    next.set(key, String(value));
    if (key === sizeKey) next.delete(pageKey);
    setParams(next);
  }
  return (
    <DetailCard
      title={config.title}
      className={'ap-report-table ap-report-table-' + table}
    >
      <PaymentDataTable
        rows={print ? rows : rows.slice((page - 1) * size, page * size)}
        columns={columns}
        label={config.title + ' table'}
        className="ap-report-data-table"
      />
      {!rows.length && <p>No sample records match this merchant.</p>}
      {!print && (
        <PaymentPagination
          total={rows.length}
          page={page}
          size={size}
          sizes={[...new Set([config.size, 10, 25, 50])]}
          label={config.title}
          onPage={(page) => change(pageKey, page)}
          onSize={(size) => change(sizeKey, size)}
        />
      )}
    </DetailCard>
  );
}

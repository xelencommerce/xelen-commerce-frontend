import type { Customer } from '../types/customer';
import { csvCell, customerDate, money } from './customer-data';
export type ExportSections = {
  details: boolean;
  financial: boolean;
  segments: boolean;
};
export function customerExportRows(
  customers: Customer[],
  sections: ExportSections,
): string[][] {
  const header = [
    'Customer ID',
    ...(sections.details ? ['Name', 'Email', 'Phone', 'Location'] : []),
    ...(sections.financial
      ? ['First purchase', 'Last purchase', 'Orders', 'Total spend']
      : []),
    ...(sections.segments ? ['Assigned segment'] : []),
  ];
  return [
    header,
    ...customers.map((customer) => [
      customer.id,
      ...(sections.details
        ? [customer.name, customer.email, customer.phone, customer.location]
        : []),
      ...(sections.financial
        ? [
            customerDate(customer.firstPurchase),
            customerDate(customer.lastPurchase),
            String(customer.orders),
            money(customer.spendCents),
          ]
        : []),
      ...(sections.segments ? [customer.segments.join(' | ')] : []),
    ]),
  ];
}
export function customerCsv(
  customers: Customer[],
  sections: ExportSections,
): string {
  return customerExportRows(customers, sections)
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n');
}
function html(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
export function customerReport(
  customers: Customer[],
  sections: ExportSections,
): string {
  const [head, ...rows] = customerExportRows(customers, sections);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Xelen sample customer report</title><style>body{font:12px system-ui;color:#111;padding:24px}table{border-collapse:collapse;width:100%}th,td{text-align:left;border-bottom:1px solid #ddd;padding:8px}h1{font-size:24px}@media print{@page{size:landscape}}</style><h1>Customer database</h1><p>Sample data — no customer information was retrieved from a backend. ${customers.length} sample records.</p><table><thead><tr>${head!.map((cell) => `<th>${html(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${html(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></html>`;
}
export function exportCustomerFile(
  customers: Customer[],
  sections: ExportSections,
  format: 'CSV' | 'PDF',
) {
  if (format === 'PDF') {
    const popup = window.open('', '_blank');
    if (!popup)
      throw new Error('Allow the print window to open, then try again.');
    popup.opener = null;
    popup.document.write(customerReport(customers, sections));
    popup.document.close();
    popup.focus();
    popup.print();
    return;
  }
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', customerCsv(customers, sections)], {
      type: 'text/csv;charset=utf-8',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'xelen-sample-customers.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

import {
  dailyReportKpis,
  dailySettlementSummary,
  dailyFlagSummary,
} from '../data/payment-reports';
import { paymentCsvRows } from './payments';
export function dailyReportCsv(date: string) {
  return paymentCsvRows([
    ['Source', 'Selected date', 'Reference date', 'Section', 'Metric', 'Value'],
    ...dailyReportKpis.map((row) => [
      'Figma sample — not a financial report',
      date,
      '2027-07-15',
      'Overview',
      row.title,
      row.value,
    ]),
    ...dailySettlementSummary.map(([label, value]) => [
      'Figma sample — not a financial report',
      date,
      '2027-07-15',
      'Settlement summary',
      label,
      value,
    ]),
    ...dailyFlagSummary.map((row) => [
      'Figma sample — not a financial report',
      date,
      '2027-07-15',
      'Flag summary',
      row.type,
      row.count,
    ]),
  ]);
}

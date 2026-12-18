import {
  reportDefaults,
  reportSectionOptions,
  extendedReportKpis,
  extendedReportTables,
  monthlyFinancialLegend,
  monthlyFinancialStats,
  monthlyRiskStats,
  monthlySettlementStats,
  weeklyFlags,
} from '../data/extended-payment-reports';
import { reportTableConfig } from '../data/report-table-config';
import type {
  ExtendedReportKind,
  ReportKind,
  ReportRange,
  ReportSelection,
  ReportRow,
} from '../types/payment-reports';
import { validRange } from './dashboard-dates';
import { paymentCsvRows, paymentMoney, paymentDate } from './payments';
export function isReportKind(value: string | null): value is ReportKind {
  return (
    !!value &&
    ['daily', 'weekly', 'monthly', 'settlement', 'profitability'].includes(
      value,
    )
  );
}
export function reportRange(
  kind: ExtendedReportKind,
  params: URLSearchParams,
): ReportRange {
  const range = {
    start: params.get('reportStart') ?? '',
    end: params.get('reportEnd') ?? '',
  };
  if (!validRange(range)) return reportDefaults[kind];
  if (kind === 'monthly') {
    const month = monthRange(range.start.slice(0, 7));
    if (month?.start !== range.start || month.end !== range.end)
      return reportDefaults[kind];
  }
  return range;
}
export function monthRange(value: string): ReportRange | null {
  if (!/^\d{4}-\d{2}$/.test(value)) return null;
  const start = value + '-01';
  const date = new Date(start + 'T00:00:00Z');
  if (
    !Number.isFinite(date.valueOf()) ||
    date.toISOString().slice(0, 10) !== start
  )
    return null;
  const lastDay = new Date(date);
  lastDay.setUTCMonth(date.getUTCMonth() + 1, 0);
  const end = lastDay.toISOString().slice(0, 10);
  return { start, end };
}
export function validReportSelection(value: ReportSelection): boolean {
  return (
    validRange(value.range) &&
    (value.kind !== 'monthly' ||
      (monthRange(value.range.start.slice(0, 7))?.start === value.range.start &&
        monthRange(value.range.start.slice(0, 7))?.end === value.range.end)) &&
    (!reportSectionOptions[value.kind as ExtendedReportKind]?.length ||
      (value.sections.length > 0 &&
        value.sections.every((section) =>
          reportSectionOptions[value.kind as ExtendedReportKind].some(
            (option) => option.id === section,
          ),
        )))
  );
}
function value(row: ReportRow, key: keyof ReportRow) {
  const val = row[key];
  return val === undefined
    ? ''
    : typeof val === 'number' && key.endsWith('Cents')
      ? paymentMoney(val)
      : key === 'date'
        ? paymentDate(String(val))
        : String(val);
}
export function extendedReportCsv(selection: ReportSelection) {
  const kind = selection.kind as ExtendedReportKind;
  const rows: (string | number)[][] = [
    [
      'Source',
      'Report',
      'Selected start',
      'Selected end',
      'Reference start',
      'Reference end',
      'Section',
      'Metric',
      'Value',
    ],
  ];
  const add = (section: string, metric: string, val: string | number) =>
    rows.push([
      'Figma sample — not a financial report',
      kind,
      selection.range.start,
      selection.range.end,
      reportDefaults[kind].start,
      reportDefaults[kind].end,
      section,
      metric,
      val,
    ]);
  selectedReportKpis(selection).forEach((item) =>
    add('Overview', item.title, item.value),
  );
  const tables =
    kind === 'weekly'
      ? (['weekly-revenue', 'weekly-top'] as const)
      : kind === 'monthly'
        ? selection.sections.includes('profitability')
          ? (['monthly-ranking'] as const)
          : []
        : kind === 'settlement'
          ? (['settlement-history'] as const)
          : (['profitability'] as const);
  if (kind === 'weekly') {
    [
      ['Total Refunds Initiated', '184'],
      ['Refund Total Volume', '$47,230.00'],
      ['Total Chargebacks Dispute', '36'],
      ['Chargeback Volume', '$12,450.00'],
      ['Avg Resolution Time', '2.3 days'],
    ].forEach(([key, val]) => add('Refund & Chargeback Rates', key!, val!));
    weeklyFlags.forEach((flag) =>
      add(
        'New flags',
        flag.merchant,
        [flag.severity, flag.description, flag.age].filter(Boolean).join(' · '),
      ),
    );
  }
  if (kind === 'monthly') {
    if (selection.sections.includes('financial')) {
      monthlyFinancialLegend.forEach((item) =>
        add('Financial summary', item.label, item.value),
      );
      monthlyFinancialStats.forEach((item) =>
        add('Financial summary', item.title, item.value),
      );
    }
    if (selection.sections.includes('risk'))
      monthlyRiskStats.forEach((item) =>
        add('Risk overview', item.title, item.value),
      );
    if (selection.sections.includes('settlements'))
      monthlySettlementStats.forEach((item) =>
        add('Settlement totals', item.title, item.value),
      );
  }
  for (const table of tables) {
    const config = reportTableConfig[table];
    const columns = config.columns.filter(
      (col) =>
        kind !== 'profitability' ||
        ![
          'grossCents',
          'platformFeeCents',
          'processingFeeCents',
          'netCents',
          'margin',
        ].includes(col.key) ||
        selection.sections.includes(
          col.key === 'grossCents'
            ? 'gross'
            : col.key === 'netCents'
              ? 'net'
              : 'fees',
        ),
    );
    for (const row of extendedReportTables[table].filter(
      (row) => !selection.merchant || row.merchant === selection.merchant,
    ))
      for (const col of columns)
        add(
          config.title,
          row.merchant + ' · ' + col.label,
          value(row, col.key),
        );
  }
  return paymentCsvRows(rows);
}

// Optional export sections govern their corresponding overview metrics too.
export function selectedReportKpis(selection: ReportSelection) {
  if (selection.kind === 'daily') return [];
  return extendedReportKpis[selection.kind].filter((_item, index) => {
    if (selection.kind === 'profitability')
      return selection.sections.includes(
        index === 0 ? 'gross' : index === 2 ? 'net' : 'fees',
      );
    if (selection.kind === 'monthly')
      return selection.sections.includes(
        index === 1 ? 'settlements' : index === 3 ? 'risk' : 'financial',
      );
    return true;
  });
}

export function monthLabel(value: string) {
  return new Date(value + '-01T00:00:00Z').toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function reportRangeLabel(range: ReportRange) {
  const start = reportDisplayDate(range.start),
    end = reportDisplayDate(range.end);
  if (range.start.slice(0, 7) === range.end.slice(0, 7))
    return start.slice(0, 2) + ' – ' + end;
  return start + ' – ' + end;
}

export function reportDisplayDate(value: string) {
  return new Date(value + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

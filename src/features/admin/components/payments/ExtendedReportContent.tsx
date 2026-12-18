import type { ExtendedReportKind } from '../../types/payment-reports';
import { WeeklyReportContent } from './WeeklyReportContent';
import { MonthlyReportContent } from './MonthlyReportContent';
import { ReportTable } from './ReportTable';
export function ExtendedReportContent({
  kind,
  print = false,
  merchant = '',
  sections,
  onFlag,
}: {
  kind: ExtendedReportKind;
  print?: boolean;
  merchant?: string;
  sections?: string[];
  onFlag?: (title: string) => void;
}) {
  if (kind === 'weekly')
    return <WeeklyReportContent print={print} onFlag={onFlag} />;
  if (kind === 'monthly')
    return <MonthlyReportContent print={print} sections={sections} />;
  return (
    <ReportTable
      table={kind === 'settlement' ? 'settlement-history' : 'profitability'}
      print={print}
      merchant={merchant}
      sections={sections}
    />
  );
}

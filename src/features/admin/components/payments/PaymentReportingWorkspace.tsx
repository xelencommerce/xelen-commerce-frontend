import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  FileText,
  Notebook,
  CalendarDays,
  Landmark,
  ChartNoAxesCombined,
  Download,
  Bell,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AdminShell } from '../AdminShell';
import { usePaymentQuery } from '../../hooks/use-payment-query';
import { usePaymentPrint } from '../../hooks/use-payment-print';
import {
  paymentReports,
  REPORT_REFERENCE_DATE,
  dailyReportKpis,
} from '../../data/payment-reports';
import type { ReportSelection } from '../../types/payment-reports';
import { extendedReportKpis } from '../../data/extended-payment-reports';
import {
  isReportKind,
  reportRange,
  extendedReportCsv,
  selectedReportKpis,
} from '../../lib/extended-payment-reports';
import { ExtendedReportContent } from './ExtendedReportContent';
import { ReportRangeControl } from './ReportRangeControl';
import { ReportMonthControl } from './ReportMonthControl';
import { dailyReportCsv } from '../../lib/payment-reports';
import { downloadSampleCsv, readPaymentFilters } from '../../lib/payments';
import { PaymentsHeader } from './PaymentsHeader';
import { PaymentWorkspaceDetailHeader } from './PaymentWorkspaceDetailHeader';
import { PaymentKpis } from './PaymentKpis';
import { PaymentNotice } from './PaymentNotice';
import { DailyReportContent } from './DailyReportContent';
import {
  GenerateReportDialog,
  type ReportExport,
} from './GenerateReportDialog';
import { ReportDateControl } from './ReportDateControl';
const icons = [FileText, Notebook, CalendarDays, Landmark, ChartNoAxesCombined];
export function PaymentReportingWorkspace() {
  const query = usePaymentQuery();
  const reportId = query.params.get('report');
  const kind = isReportKind(reportId) ? reportId : null;
  const report = paymentReports.find((report) => report.id === kind);
  const daily = kind === 'daily';
  const date =
    readPaymentFilters(
      new URLSearchParams({ from: query.params.get('date') ?? '' }),
    ).from || REPORT_REFERENCE_DATE;
  const range =
    kind && kind !== 'daily'
      ? reportRange(kind, query.params)
      : { start: date, end: date };
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [notice, setNotice] = useState('');
  const { printRecord, setPrintRecord } = usePaymentPrint<ReportSelection>();
  const back = new URLSearchParams(query.params);
  back.delete('report');
  back.delete('date');
  useEffect(() => {
    const previous = document.title;
    document.title = (report?.title ?? 'Reporting') + ' | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, [report?.title]);
  function generate(value: ReportExport) {
    if (!kind) return;
    close();
    const selection: ReportSelection = {
      kind,
      range: { start: value.date, end: value.end },
      merchant: value.merchant,
      sections: value.sections,
    };
    if (value.format === 'csv')
      downloadSampleCsv(
        kind === 'daily'
          ? dailyReportCsv(value.date)
          : extendedReportCsv(selection),
        `zellen-sample-${kind}-report-${value.date}.csv`,
      );
    else setPrintRecord(selection);
    query.change(
      kind === 'daily'
        ? { date: value.date }
        : { reportStart: value.date, reportEnd: value.end },
    );
    setNotice(
      'Sample report export prepared locally. No email was sent or stored; figures remain the fixed Figma reference.',
    );
  }
  return (
    <AdminShell
      className={
        'admin-payments ap-reporting' +
        (kind ? ' ap-daily-report ap-report-detail ap-report-' + kind : '')
      }
    >
      {({ mobileOpen, onMenu, onUnavailable }) => (
        <>
          {kind ? (
            <PaymentWorkspaceDetailHeader
              title={report!.title}
              backLabel="reporting"
              backTo={'/admin/payments?' + back.toString()}
              mobileOpen={mobileOpen}
              onMenu={onMenu}
            >
              {daily ? (
                <ReportDateControl
                  value={date}
                  onChange={(date) => query.change({ date })}
                />
              ) : kind === 'monthly' ? (
                <ReportMonthControl
                  value={range.start.slice(0, 7)}
                  onChange={(range) =>
                    query.change({
                      reportStart: range.start,
                      reportEnd: range.end,
                    })
                  }
                />
              ) : (
                <ReportRangeControl
                  singleDate={kind === 'weekly'}
                  value={range}
                  onChange={(range) =>
                    query.change({
                      reportStart: range.start,
                      reportEnd: range.end,
                    })
                  }
                />
              )}
              <Button
                className="ap-button ap-primary"
                onClick={() => setOpen(true)}
              >
                <Download size={20} />
                Export report
              </Button>
              <button
                className="dashboard-icon-button dashboard-notifications"
                type="button"
                aria-label="Notifications"
                onClick={() => onUnavailable('Notifications')}
              >
                <Bell size={22} />
              </button>
            </PaymentWorkspaceDetailHeader>
          ) : (
            <PaymentsHeader
              tab="reporting"
              navigationOpen={mobileOpen}
              onMenu={onMenu}
              onUnavailable={onUnavailable}
              preset={query.preset}
              range={query.range}
              onTabChange={query.selectTab}
              onRangeChange={(range, preset) =>
                query.change({
                  period: preset,
                  reportFrom: preset === 'custom' ? range.start : null,
                  reportTo: preset === 'custom' ? range.end : null,
                })
              }
            />
          )}
          <PaymentNotice message={notice} onClose={() => setNotice('')} />
          {kind ? (
            <>
              <PaymentKpis
                directionStyle={kind === 'monthly' ? 'vertical' : 'diagonal'}
                items={daily ? dailyReportKpis : extendedReportKpis[kind]}
              />
              {daily ? (
                <DailyReportContent />
              ) : (
                <ExtendedReportContent
                  kind={kind}
                  onFlag={(title) =>
                    onUnavailable(
                      title +
                        ' — linked flag detail not supplied for this reference',
                    )
                  }
                />
              )}
            </>
          ) : reportId ? (
            <section className="dashboard-card ap-empty">
              <h2>Report not found</h2>
              <Button
                className="ap-button"
                onClick={() => query.change({ report: null })}
              >
                Back to reporting
              </Button>
            </section>
          ) : (
            <section className="dashboard-card ap-reports-list">
              <h2>Reports</h2>
              <p>Generate and export platform reports</p>
              <div>
                {paymentReports.map((report, index) => {
                  const Icon = icons[index]!;
                  return (
                    <button
                      type="button"
                      key={report.id}
                      onClick={() =>
                        query.change({
                          report: report.id,
                          date: null,
                          reportStart: null,
                          reportEnd: null,
                        })
                      }
                    >
                      <span className="ap-report-icon">
                        <Icon size={22} />
                      </span>
                      <span>
                        <strong>{report.title}</strong>
                        <small>{report.description}</small>
                      </span>
                      <ArrowRight size={24} />
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          {open && kind && (
            <GenerateReportDialog
              kind={kind}
              date={daily ? date : range.start}
              end={daily ? date : range.end}
              onClose={close}
              onGenerate={generate}
            />
          )}
          {printRecord && (
            <section className="ap-print-only">
              <h1>
                {
                  paymentReports.find(
                    (report) => report.id === printRecord.kind,
                  )?.title
                }{' '}
                sample · {printRecord.range.start} – {printRecord.range.end}
              </h1>
              <p>
                Fixed Figma reference from 15 July 2027. Not a financial
                statement. No email was sent.
              </p>
              <PaymentKpis
                directionStyle={
                  printRecord.kind === 'monthly' ? 'vertical' : 'diagonal'
                }
                items={
                  printRecord.kind === 'daily'
                    ? dailyReportKpis
                    : selectedReportKpis(printRecord)
                }
              />
              {printRecord.kind === 'daily' ? (
                <DailyReportContent />
              ) : (
                <ExtendedReportContent
                  kind={printRecord.kind}
                  print
                  merchant={printRecord.merchant}
                  sections={printRecord.sections}
                />
              )}
            </section>
          )}
        </>
      )}
    </AdminShell>
  );
}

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
  const daily = query.params.get('report') === 'daily';
  const date =
    readPaymentFilters(
      new URLSearchParams({ from: query.params.get('date') ?? '' }),
    ).from || REPORT_REFERENCE_DATE;
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [notice, setNotice] = useState('');
  const { printRecord, setPrintRecord } = usePaymentPrint<{ date: string }>();
  const back = new URLSearchParams(query.params);
  back.delete('report');
  back.delete('date');
  useEffect(() => {
    const previous = document.title;
    document.title =
      (daily ? 'Daily report' : 'Reporting') + ' | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, [daily]);
  function generate(value: ReportExport) {
    close();
    if (value.format === 'csv')
      downloadSampleCsv(
        dailyReportCsv(value.date),
        'zellen-sample-daily-report-' + value.date + '.csv',
      );
    else setPrintRecord({ date: value.date });
    query.change({ date: value.date });
    setNotice(
      'Sample report export prepared locally. No email was sent or stored; figures remain the fixed Figma reference.',
    );
  }
  return (
    <AdminShell
      className={
        'admin-payments ap-reporting' + (daily ? ' ap-daily-report' : '')
      }
    >
      {({ mobileOpen, onMenu, onUnavailable }) => (
        <>
          {daily ? (
            <PaymentWorkspaceDetailHeader
              title="Daily report"
              backLabel="reporting"
              backTo={'/admin/payments?' + back.toString()}
              mobileOpen={mobileOpen}
              onMenu={onMenu}
            >
              <ReportDateControl
                value={date}
                onChange={(date) => query.change({ date })}
              />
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
          {daily ? (
            <>
              <PaymentKpis items={dailyReportKpis} />
              <DailyReportContent />
            </>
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
                        report.id === 'daily'
                          ? query.change({ report: 'daily' })
                          : onUnavailable(
                              report.title +
                                ' — detailed design and integration not supplied',
                            )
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
          {open && (
            <GenerateReportDialog
              date={date}
              onClose={close}
              onGenerate={generate}
            />
          )}
          {printRecord && (
            <section className="ap-print-only">
              <h1>Daily report sample · {printRecord.date}</h1>
              <p>
                Fixed Figma reference from 15 July 2027. Not a financial
                statement. No email was sent.
              </p>
              <PaymentKpis items={dailyReportKpis} />
              <DailyReportContent />
            </section>
          )}
        </>
      )}
    </AdminShell>
  );
}

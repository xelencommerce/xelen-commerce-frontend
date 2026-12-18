import { useState } from 'react';
import { Mail } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import { PaymentSelect } from './PaymentControls';
import type { ReportKind } from '../../types/payment-reports';
import {
  reportDefaults,
  reportDefaultSections,
  reportSectionOptions,
  extendedReportTables,
} from '../../data/extended-payment-reports';
import {
  monthRange,
  validReportSelection,
} from '../../lib/extended-payment-reports';
import { ReportRangeControl } from './ReportRangeControl';
import {
  reportDisplayDate,
  reportRangeLabel,
} from '../../lib/extended-payment-reports';
import { REPORT_REFERENCE_DATE } from '../../data/payment-reports';
import { paymentDate } from '../../lib/payments';
const schema = z.object({
  date: z.iso.date(),
  end: z.iso.date(),
  merchant: z.string(),
  sections: z.array(z.string()),
  format: z.enum(['csv', 'pdf']),
  email: z.email('Enter a valid email address.').max(254),
});
export type ReportExport = z.infer<typeof schema>;
export function GenerateReportDialog({
  date,
  onClose,
  onGenerate,
  kind = 'daily',
  end = date,
}: {
  kind?: ReportKind;
  end?: string;
  date: string;
  onClose: () => void;
  onGenerate: (value: ReportExport) => void;
}) {
  const {
    control,
    register,
    setValue,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<ReportExport>({
    resolver: zodResolver(
      schema.superRefine((value, ctx) => {
        if (
          !validReportSelection({
            kind,
            range: { start: value.date, end: value.end },
            merchant: value.merchant,
            sections: kind === 'daily' ? [] : reportDefaultSections[kind],
          })
        )
          ctx.addIssue({
            code: 'custom',
            path: ['end'],
            message: 'Select a valid start and end date.',
          });
        if (
          kind !== 'daily' &&
          reportSectionOptions[kind].length &&
          (!value.sections.length ||
            value.sections.some(
              (section) =>
                !reportSectionOptions[kind].some(
                  (option) => option.id === section,
                ),
            ))
        )
          ctx.addIssue({
            code: 'custom',
            path: ['sections'],
            message: 'Select at least one report section.',
          });
      }),
    ),
    mode: 'onChange',
    defaultValues: {
      date,
      end,
      merchant: '',
      sections: kind === 'daily' ? [] : reportDefaultSections[kind],
      format: 'pdf',
      email: '',
    },
  });
  const values = useWatch({ control });
  const [custom, setCustom] = useState(
    kind === 'daily'
      ? date !== REPORT_REFERENCE_DATE
      : date !== reportDefaults[kind].start || end !== reportDefaults[kind].end,
  );
  const range = { start: values.date ?? date, end: values.end ?? end };
  const sectionOptions = kind === 'daily' ? [] : reportSectionOptions[kind];
  const descriptions = {
    daily:
      'Transaction summary, settlement summary and flag count for one day.',
    weekly:
      'Revenue by merchant, refund and chargeback rates, top-performing merchants and new flags.',
    monthly:
      'Financial summary, merchant profitability ranking, settlement totals and risk overview.',
    settlement: 'Per-merchant settlement history for a selected period.',
    profitability:
      'Gross revenue, fees and net payable per merchant for a selected period.',
  };
  return (
    <Modal
      title={`Generate ${kind} report`}
      description={descriptions[kind]}
      onClose={onClose}
      className="ap-refund-modal ap-generate-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(onGenerate)(event);
        }}
      >
        {kind === 'daily' ? (
          <div className="ap-field">
            <span>Date</span>
            <PaymentSelect
              label="Report date options"
              multiple={false}
              selected={[custom ? 'custom' : 'today']}
              placeholder="Select date"
              options={[
                {
                  value: 'today',
                  label: 'Today — ' + paymentDate(REPORT_REFERENCE_DATE),
                },
                { value: 'custom', label: 'Select another date' },
              ]}
              onChange={(values) => {
                const next = values[0] === 'custom';
                setCustom(next);
                if (!next)
                  setValue('date', REPORT_REFERENCE_DATE, {
                    shouldValidate: true,
                  });
                if (!next)
                  setValue('end', REPORT_REFERENCE_DATE, {
                    shouldValidate: true,
                  });
              }}
            />
            {custom && (
              <input
                className="ap-field-control"
                type="date"
                aria-label="Custom report date"
                {...register('date', {
                  onChange: (event: { target: HTMLInputElement }) => {
                    setValue('end', event.target.value, {
                      shouldValidate: true,
                    });
                  },
                })}
              />
            )}
          </div>
        ) : kind === 'monthly' ? (
          <div className="ap-field">
            <span>Month</span>
            <PaymentSelect
              label="Report month options"
              multiple={false}
              selected={[custom ? 'custom' : 'reference']}
              placeholder="Select month"
              options={[
                { value: 'reference', label: 'July 2027' },
                { value: 'custom', label: 'Select another month' },
              ]}
              onChange={(options) => {
                setCustom(options[0] === 'custom');
                if (options[0] !== 'custom') {
                  setValue('date', '2027-07-01', { shouldValidate: true });
                  setValue('end', '2027-07-31', { shouldValidate: true });
                }
              }}
            />
            {custom && (
              <input
                type="month"
                className="ap-field-control"
                aria-label="Custom report month"
                value={range.start.slice(0, 7)}
                onChange={(event) => {
                  const next = monthRange(event.target.value);
                  if (next) {
                    setValue('date', next.start, { shouldValidate: true });
                    setValue('end', next.end, { shouldValidate: true });
                  }
                }}
              />
            )}
          </div>
        ) : (
          <div className="ap-field">
            <span>{kind === 'weekly' ? 'Week range' : 'Date range'}</span>
            <PaymentSelect
              label="Report range options"
              multiple={false}
              selected={[custom ? 'custom' : 'reference']}
              placeholder="Select range"
              options={[
                {
                  value: 'reference',
                  label:
                    kind === 'profitability'
                      ? reportDisplayDate(reportDefaults[kind].start) +
                        ' - ' +
                        reportDisplayDate(reportDefaults[kind].end)
                      : reportRangeLabel(reportDefaults[kind]),
                },
                { value: 'custom', label: 'Select another range' },
              ]}
              onChange={(options) => {
                setCustom(options[0] === 'custom');
                if (options[0] !== 'custom') {
                  setValue('date', reportDefaults[kind].start, {
                    shouldValidate: true,
                  });
                  setValue('end', reportDefaults[kind].end, {
                    shouldValidate: true,
                  });
                }
              }}
            />
            {custom && (
              <ReportRangeControl
                value={range}
                onChange={(next) => {
                  setValue('date', next.start, { shouldValidate: true });
                  setValue('end', next.end, { shouldValidate: true });
                }}
              />
            )}
          </div>
        )}
        {(kind === 'settlement' || kind === 'profitability') && (
          <div className="ap-field">
            <span>Merchant</span>
            <PaymentSelect
              label="Report merchant"
              multiple={false}
              selected={[values.merchant || 'all']}
              placeholder="All merchants"
              options={[
                { value: 'all', label: 'All merchants' },
                ...[
                  ...new Set(
                    extendedReportTables[
                      kind === 'settlement'
                        ? 'settlement-history'
                        : 'profitability'
                    ].map((row) => row.merchant),
                  ),
                ].map((merchant) => ({ value: merchant, label: merchant })),
              ]}
              onChange={(options) =>
                setValue(
                  'merchant',
                  options[0] === 'all' ? '' : (options[0] ?? ''),
                  { shouldValidate: true },
                )
              }
            />
          </div>
        )}
        {sectionOptions.length > 0 && (
          <fieldset className="ap-report-section-options">
            <legend>Include sections</legend>
            {sectionOptions.map((section) => (
              <label key={section.id}>
                <input
                  type="checkbox"
                  value={section.id}
                  {...register('sections')}
                />
                {section.label}
              </label>
            ))}
            {errors.sections && (
              <p role="alert" className="ap-error">
                {errors.sections.message}
              </p>
            )}
          </fieldset>
        )}
        <fieldset className="ap-report-formats">
          <legend>Export format</legend>
          {(['csv', 'pdf'] as const).map((format) => (
            <label key={format} data-selected={values.format === format}>
              <input type="radio" value={format} {...register('format')} />
              <span>
                <strong>{format.toUpperCase()}</strong>
                <small>
                  {format === 'csv'
                    ? 'Raw data for spreadsheets and analysis'
                    : 'Formatted report, ready to share'}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="ap-field">
          <span>Send to email</span>
          <span className="ap-report-email">
            <Mail size={20} />
            <input
              aria-label="Send to email"
              type="email"
              placeholder="name@company.com"
              aria-invalid={!!errors.email}
              aria-describedby="report-email-help"
              {...register('email')}
            />
          </span>
          {errors.email && (
            <span role="alert" className="ap-error">
              {errors.email.message}
            </span>
          )}
          <small id="report-email-help">
            Preview export only. No email is sent or saved.
          </small>
        </label>
        {(errors.date || errors.end) && (
          <p role="alert" className="ap-error">
            Select a valid date.
          </p>
        )}
        <footer>
          <Button className="ap-button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="ap-button ap-primary"
            type="submit"
            disabled={!isValid}
          >
            Generate report
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

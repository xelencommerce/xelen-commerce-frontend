import { useState } from 'react';
import { Mail } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import { PaymentSelect } from './PaymentControls';
import { REPORT_REFERENCE_DATE } from '../../data/payment-reports';
import { paymentDate } from '../../lib/payments';
const schema = z.object({
  date: z.iso.date(),
  format: z.enum(['csv', 'pdf']),
  email: z.email('Enter a valid email address.').max(254),
});
export type ReportExport = z.infer<typeof schema>;
export function GenerateReportDialog({
  date,
  onClose,
  onGenerate,
}: {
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
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: { date, format: 'pdf', email: '' },
  });
  const values = useWatch({ control });
  const [custom, setCustom] = useState(date !== REPORT_REFERENCE_DATE);
  return (
    <Modal
      title="Generate daily report"
      description="Transaction summary, settlement summary and flag count for one day."
      onClose={onClose}
      className="ap-refund-modal ap-generate-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(onGenerate)(event);
        }}
      >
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
            }}
          />
          {custom && (
            <input
              className="ap-field-control"
              type="date"
              aria-label="Custom report date"
              {...register('date')}
            />
          )}
        </div>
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
        {errors.date && (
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

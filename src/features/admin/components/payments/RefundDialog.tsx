import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import { settlementItems } from '../../data/payments';
import { refundReasons } from '../../data/refund-reasons';
import { paymentMoney } from '../../lib/payments';
import { PaymentSelect } from './PaymentControls';

const refundSchema = z.object({
  transaction: z.string().min(1, 'Select an itemised transaction.'),
  reason: z
    .string()
    .refine(
      (value) => (refundReasons as readonly string[]).includes(value),
      'Select a refund reason.',
    ),
  initiatedBy: z.enum(['Client', 'Merchant']),
  notes: z.string().trim().max(2000, 'Use 2,000 characters or fewer.'),
});
type RefundForm = z.infer<typeof refundSchema>;

export function RefundDialog({
  onClose,
  onPreview,
}: {
  onClose: () => void;
  onPreview: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<RefundForm>({
    resolver: zodResolver(refundSchema),
    defaultValues: {
      transaction: '',
      reason: '',
      initiatedBy: 'Merchant',
      notes: '',
    },
  });
  const transaction = useWatch({ control, name: 'transaction' });
  const reason = useWatch({ control, name: 'reason' });
  return (
    <Modal
      title="Request Refund"
      description="Refund an itemised transaction from settlement STL-88453."
      onClose={onClose}
      className="ap-refund-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(() => onPreview())(event);
        }}
      >
        <div className="ap-field">
          <span>Itemised transaction</span>
          <PaymentSelect
            label="Itemised transaction"
            placeholder="Select transaction"
            multiple={false}
            options={settlementItems.map((item) => ({
              value: item.id,
              label: `${item.id} · ${item.customer} · ${paymentMoney(item.amount)}`,
            }))}
            selected={transaction ? [transaction] : []}
            onChange={(values) =>
              setValue('transaction', values[0] ?? '', { shouldValidate: true })
            }
          />
          {errors.transaction && (
            <p role="alert" className="ap-error">
              {errors.transaction.message}
            </p>
          )}
        </div>
        <div className="ap-field">
          <span>Refund reason</span>
          <PaymentSelect
            label="Refund reason"
            placeholder="Select the reason"
            multiple={false}
            menuClassName="ap-refund-reasons"
            menuOffset={4}
            options={refundReasons.map((value) => ({ value, label: value }))}
            selected={reason ? [reason] : []}
            onChange={(values) =>
              setValue('reason', values[0] ?? '', { shouldValidate: true })
            }
          />
          {errors.reason && (
            <p role="alert" className="ap-error">
              {errors.reason.message}
            </p>
          )}
        </div>
        <fieldset className="ap-refund-initiator">
          <legend>Initiated by</legend>
          {(['Client', 'Merchant'] as const).map((value) => (
            <label key={value}>
              <input type="radio" value={value} {...register('initiatedBy')} />
              <span>
                <strong>{value}</strong>
                <small>
                  {value === 'Client'
                    ? 'The customer asked for this refund.'
                    : 'The merchant is issuing this refund.'}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="ap-field">
          <label htmlFor="ap-refund-notes">Additional notes</label>
          <textarea
            id="ap-refund-notes"
            placeholder="Add any details about this refund request..."
            {...register('notes')}
            aria-invalid={Boolean(errors.notes)}
          />
          {errors.notes && (
            <p role="alert" className="ap-error">
              {errors.notes.message}
            </p>
          )}
        </div>
        <footer>
          <Button className="ap-button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="ap-button ap-primary">
            Request refund
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

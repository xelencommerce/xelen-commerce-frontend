import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import type { RiskFlag } from '../../types/payment-risk';
import { DetailList } from './PaymentDetailPrimitives';
const schema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Enter a reason for dismissal.')
    .max(2000, 'Use 2,000 characters or fewer.'),
});
export function DismissFlagDialog({
  record,
  onClose,
  onConfirm,
}: {
  record: RiskFlag;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { reason: '' },
  });
  return (
    <Modal
      title="Dismiss flag"
      description="The sample flag will be closed in this preview only."
      onClose={onClose}
      className="ap-refund-modal ap-dismiss-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit((value) => onConfirm(value.reason))(event);
        }}
      >
        <div className="ap-dismiss-summary">
          <DetailList
            rows={[
              ['Flag ID', record.id],
              ['Merchant', record.merchant],
              ['Flag type', record.type],
              ['Severity', record.severity],
            ]}
          />
        </div>
        <label className="ap-field">
          <span>Reason for dismissal</span>
          <textarea
            aria-label="Reason for dismissal"
            placeholder="Explain why this flag is being dismissed..."
            aria-invalid={!!errors.reason}
            aria-describedby="dismissal-help"
            {...register('reason')}
          />
          <small id="dismissal-help">
            Required. Preview only; nothing is sent to the compliance team.
          </small>
        </label>
        {errors.reason && (
          <p role="alert" className="ap-error">
            {errors.reason.message}
          </p>
        )}
        <footer>
          <Button variant="secondary" className="ap-button" onClick={onClose}>
            Cancel
          </Button>
          <Button className="ap-button ap-primary" type="submit">
            Dismiss flag
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

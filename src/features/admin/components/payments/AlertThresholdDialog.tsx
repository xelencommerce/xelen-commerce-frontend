import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Info } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import {
  thresholdOptions,
  type ThresholdConfiguration,
  type ThresholdMinutes,
} from '../../types/payment-operations';
import { PaymentSelect } from './PaymentControls';

export function AlertThresholdDialog({
  minutes,
  flaggedCount,
  selectedCount,
  onClose,
  onApply,
}: {
  minutes: ThresholdMinutes;
  flaggedCount: number;
  selectedCount: number;
  onClose: () => void;
  onApply: (value: ThresholdConfiguration) => void;
}) {
  const schema = z
    .object({
      minutes: z
        .string()
        .refine(
          (value) => thresholdOptions.some((option) => option.value === value),
          'Select a valid threshold.',
        ),
      all: z.boolean(),
    })
    .refine((value) => value.all || selectedCount > 0, {
      message:
        'Select pending payments or apply the threshold to all payments.',
      path: ['all'],
    });
  const {
    control,
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<{ minutes: string; all: boolean }>({
    resolver: zodResolver(schema),
    defaultValues: { minutes: String(minutes), all: true },
  });
  const selected = useWatch({ control, name: 'minutes' });
  return (
    <Modal
      title="Configure Alert Threshold"
      onClose={onClose}
      className="ap-refund-modal ap-threshold-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit((value) =>
            onApply({
              minutes: Number(value.minutes) as ThresholdMinutes,
              all: value.all,
            }),
          )(event);
        }}
      >
        <div className="ap-threshold-summary">
          <span>
            <Info size={22} />
          </span>
          <div>
            <p>Alert Threshold</p>
            <strong>{flaggedCount} payments currently flagged</strong>
          </div>
        </div>
        <div className="ap-field">
          <span>Flag payments pending longer than</span>
          <PaymentSelect
            label="Pending payment alert threshold"
            placeholder="Select threshold"
            multiple={false}
            menuClassName="ap-threshold-options"
            menuOffset={4}
            options={[...thresholdOptions]}
            selected={[selected]}
            onChange={(values) =>
              setValue('minutes', values[0] ?? '', { shouldValidate: true })
            }
          />
          {errors.minutes && (
            <p role="alert" className="ap-error">
              {errors.minutes.message}
            </p>
          )}
        </div>
        <div>
          <label className="ap-apply-all">
            <input type="checkbox" {...register('all')} />
            Apply for all payments
          </label>
          {errors.all && (
            <p role="alert" className="ap-error">
              {errors.all.message}
            </p>
          )}
        </div>
        <footer>
          <Button className="ap-button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="ap-button ap-primary">
            Confirm
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

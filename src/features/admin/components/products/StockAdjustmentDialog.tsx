import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import {
  stockAdjustmentSchema,
  type StockAdjustmentFields,
} from '../../schemas/store-stock';
import type { StockAdjustment, StoreRow } from '../../types/products-store';
export function StockAdjustmentDialog({
  row,
  onClose,
  onSave,
}: {
  row: StoreRow;
  onClose: () => void;
  onSave: (value: StockAdjustment) => void;
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm<StockAdjustmentFields>({
    resolver: zodResolver(stockAdjustmentSchema),
    mode: 'onChange',
    defaultValues: { current: '', reserved: '', reason: '' },
  });
  const values = useWatch({ control });
  const valid =
    /^\d+$/.test(values.current ?? '') &&
    /^\d+$/.test(values.reserved ?? '') &&
    Number(values.current) >= Number(values.reserved);
  const available = valid
    ? String(Number(values.current) - Number(values.reserved))
    : '';
  return (
    <Modal
      title="Adjust Amount"
      description={
        'Update stock for ' +
        row.title +
        ' · ' +
        row.variant +
        '. Changes are logged in the local sample history.'
      }
      onClose={onClose}
      className="ap-refund-modal ps-stock-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit((value) =>
            onSave({
              current: Number(value.current),
              reserved: Number(value.reserved),
              reason: value.reason,
            }),
          )(event);
        }}
      >
        <div className="ap-field">
          <span>Current levels</span>
          <dl className="ps-current-levels">
            {[
              ['Current stock', row.stock ?? 0],
              ['Reserved stock', row.reserved ?? 0],
              ['Available stock', row.available ?? 0],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {(['current', 'reserved'] as const).map((key) => (
          <div className="ap-field" key={key}>
            <label htmlFor={'stock-' + key}>New {key} stock</label>
            <input
              id={'stock-' + key}
              className="ap-field-control"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Enter amount"
              aria-invalid={!!errors[key]}
              aria-describedby={
                errors[key] ? 'stock-' + key + '-error' : undefined
              }
              {...register(key)}
            />
            {errors[key] && (
              <span
                role="alert"
                className="ap-error"
                id={'stock-' + key + '-error'}
              >
                {errors[key].message}
              </span>
            )}
          </div>
        ))}
        <label className="ap-field">
          <span>Available stock</span>
          <input
            className="ap-field-control"
            readOnly
            placeholder="Calculated automatically"
            value={available}
            disabled={!valid}
          />
        </label>
        <div className="ap-field">
          <label htmlFor="stock-reason">Reason for adjustment *</label>
          <textarea
            id="stock-reason"
            rows={6}
            placeholder="Describe why the stock is being adjusted (required)..."
            aria-invalid={!!errors.reason}
            aria-describedby={errors.reason ? 'stock-reason-error' : undefined}
            {...register('reason')}
          />
          {errors.reason && (
            <span role="alert" className="ap-error" id="stock-reason-error">
              {errors.reason.message}
            </span>
          )}
        </div>
        <footer>
          <Button className="ap-button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="ap-button ap-primary"
            type="submit"
            disabled={!isValid}
          >
            Adjust Amount
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

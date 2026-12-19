import { useState, type RefObject } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { Button } from '@/components/ui/Button';
import { PaymentSelect } from '../payments/PaymentControls';
import { useStore } from '../../lib/store-context';
import type { StoreRow } from '../../types/products-store';
import { segmentSampleCount } from '../../lib/store-segments';
export function StoreSegments({
  anchor,
  onClose,
  rows,
}: {
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  rows: StoreRow[];
}) {
  const { segments, setSegments, setNotice } = useStore();
  const [draft, setDraft] = useState(() =>
    segments.length
      ? segments
      : [{ id: crypto.randomUUID(), name: '', rule: '', value: '' }],
  );
  const [error, setError] = useState('');
  const update = (id: string, change: Partial<(typeof draft)[number]>) =>
    setDraft((old) => old.map((s) => (s.id === id ? { ...s, ...change } : s)));
  return (
    <AnchoredPopover
      anchor={anchor}
      title="Customer Segment"
      width={760}
      className="ap-popover ps-segments"
      closeButtonClassName="ap-icon-button"
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            draft.some(
              (s) =>
                !s.name.trim() ||
                !s.rule ||
                !s.value.trim() ||
                (s.rule !== 'Purchased category' &&
                  (!/^\d+(?:\.\d{1,2})?$/.test(s.value) ||
                    (s.rule === 'Inactive for' && !/^\d+$/.test(s.value)))),
            )
          ) {
            setError(
              'Complete every segment with a name, rule and nonnegative value. Inactive for uses whole days.',
            );
            return;
          }
          if (
            new Set(draft.map((s) => s.name.trim().toLowerCase())).size !==
            draft.length
          ) {
            setError('Use a unique name for each segment.');
            return;
          }
          setSegments(
            draft.map((s) => ({
              ...s,
              name: s.name.trim(),
              value: s.value.trim(),
            })),
          );
          setNotice(
            'Sample segment definitions saved for this visit only. No customers were changed in the database.',
          );
          onClose();
        }}
      >
        <div className="ps-segment-body">
          {draft.map((s, i) => (
            <div className="ps-segment-row" key={s.id}>
              <input
                aria-label={`Segment ${i + 1} name`}
                placeholder="Segment name"
                maxLength={80}
                value={s.name}
                onChange={(e) => update(s.id, { name: e.target.value })}
              />
              <PaymentSelect
                label={`Segment ${i + 1} rule`}
                options={[
                  'Spent over',
                  'Purchased category',
                  'Inactive for',
                ].map((value) => ({ value, label: value }))}
                selected={s.rule ? [s.rule] : []}
                multiple={false}
                menuWidth={240}
                menuAlign="start"
                menuClassName="ps-rule-options"
                placeholder="Rule"
                onChange={(values) => update(s.id, { rule: values[0] ?? '' })}
              />
              <input
                aria-label={`Segment ${i + 1} value`}
                placeholder="Value"
                maxLength={80}
                value={s.value}
                onChange={(e) => update(s.id, { value: e.target.value })}
              />
              <input
                aria-label={`Segment ${i + 1} customers count`}
                placeholder="Customers Count"
                readOnly
                value={
                  s.rule && s.value
                    ? (segmentSampleCount(s, rows) ?? 'Unavailable')
                    : ''
                }
              />
              <button
                type="button"
                className="ap-icon-button"
                aria-label={`Remove segment ${i + 1}`}
                onClick={() =>
                  setDraft((old) => old.filter((v) => v.id !== s.id))
                }
              >
                <Trash2 size={22} />
              </button>
              {s.rule === 'Purchased category' && (
                <small>
                  Purchase-category data is not supplied; the matching count is
                  unavailable.
                </small>
              )}
            </div>
          ))}
          <Button
            className="ap-button"
            variant="secondary"
            onClick={() =>
              setDraft((old) => [
                ...old,
                { id: crypto.randomUUID(), name: '', rule: '', value: '' },
              ])
            }
          >
            <Plus size={22} />
            Add Segment
          </Button>
          {error && (
            <p role="alert" className="ap-error">
              {error}
            </p>
          )}
        </div>
        <footer>
          <Button className="ap-button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="ap-button ap-primary">
            Save
          </Button>
        </footer>
      </form>
    </AnchoredPopover>
  );
}

import { Plus, Trash2 } from 'lucide-react';
import type { RefObject } from 'react';
import { CustomerPopover } from './CustomerPopover';
import { CustomerButton } from './CustomerUi';
import { useCustomers } from '../lib/customer-context';
import { segmentCount } from '../lib/customer-data';
import type { CustomerSegment } from '../types/customer';
import { CustomerRuleSelect } from './CustomerRuleSelect';
export function CustomerSegments({
  anchor,
  onClose,
}: {
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const { customers, segments, setSegments } = useCustomers();
  function update(id: string, change: Partial<CustomerSegment>) {
    setSegments(
      segments.map((segment) =>
        segment.id === id
          ? { ...segment, ...change, referenceCount: undefined }
          : segment,
      ),
    );
  }
  return (
    <CustomerPopover
      anchor={anchor}
      title="Customer Segment"
      width={760}
      onClose={onClose}
      className="customer-segment-panel"
    >
      <div className="customer-segment-rows">
        {segments.map((segment, index) => (
          <div className="customer-segment-row" key={segment.id}>
            <input
              aria-label={`Segment ${index + 1} name`}
              placeholder="Segment name"
              value={segment.name}
              maxLength={80}
              onChange={(event) =>
                update(segment.id, { name: event.target.value })
              }
            />
            <CustomerRuleSelect
              label={`Segment ${index + 1} rule`}
              value={segment.rule}
              onChange={(rule) => update(segment.id, { rule })}
            />
            <div className="customer-segment-value">
              {segment.rule === 'Spent over' && <span>$</span>}
              <input
                aria-label={`Segment ${index + 1} value`}
                type={segment.rule === 'Purchased category' ? 'text' : 'number'}
                min="0"
                placeholder="Value"
                value={segment.value}
                onChange={(event) =>
                  update(segment.id, { value: event.target.value })
                }
              />
            </div>
            <input
              aria-label={`Segment ${index + 1} customers count`}
              placeholder="Customers Count"
              readOnly
              value={
                segment.name && segment.value
                  ? segmentCount(segment, customers)
                  : ''
              }
            />
            <button
              type="button"
              className="md-icon-button"
              aria-label={`Remove segment ${index + 1}`}
              onClick={() =>
                setSegments(segments.filter((value) => value.id !== segment.id))
              }
            >
              <Trash2 size={22} />
            </button>
            {segment.rule === 'Purchased category' && (
              <small>Purchase categories are unavailable in this sample.</small>
            )}
          </div>
        ))}
        <CustomerButton
          onClick={() =>
            setSegments([
              ...segments,
              {
                id: crypto.randomUUID(),
                name: '',
                rule: '',
                value: '',
              },
            ])
          }
        >
          <Plus size={22} />
          Add Segment
        </CustomerButton>
        <p className="sr-only">Sample segments are kept for this visit only.</p>
      </div>
    </CustomerPopover>
  );
}

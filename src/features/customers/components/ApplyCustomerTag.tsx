import { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { useCustomers } from '../lib/customer-context';
import { segmentNames } from '../data/customer-fixtures';
import { CustomerButton } from './CustomerUi';
export function ApplyCustomerTag({
  ids,
  onClose,
  onDone,
}: {
  ids: string[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const { segments, applyTag } = useCustomers();
  const [tag, setTag] = useState('High Value');
  const names = [
    ...new Set([
      ...segmentNames,
      ...segments.map((segment) => segment.name).filter(Boolean),
    ]),
  ];
  return (
    <Modal
      title="Apply Segment Tag"
      description={`${ids.length} selected sample ${ids.length === 1 ? 'customer' : 'customers'}. Changes apply only to this visit.`}
      onClose={onClose}
      className="customer-tag-modal"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!ids.length) return;
          applyTag(ids, tag);
          onDone('Segment tag applied to the selected samples for this visit.');
          onClose();
        }}
      >
        <label>
          Assigned segment
          <select value={tag} onChange={(event) => setTag(event.target.value)}>
            {names.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <footer>
          <CustomerButton onClick={onClose}>Cancel</CustomerButton>
          <CustomerButton
            type="submit"
            variant="primary"
            disabled={!ids.length}
          >
            Apply tag
          </CustomerButton>
        </footer>
      </form>
    </Modal>
  );
}

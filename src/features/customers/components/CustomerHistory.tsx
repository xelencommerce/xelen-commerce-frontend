import { Modal } from '@/components/common/Modal';
import { membershipHistory } from '../data/customer-fixtures';
import { CustomerButton } from './CustomerUi';
export function CustomerHistory({
  reference,
  onClose,
}: {
  reference: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Segment Membership History"
      onClose={onClose}
      className="customer-history-modal"
    >
      {reference ? (
        <ol className="customer-membership-history">
          {membershipHistory.map((event, index) => (
            <li key={index} data-added={event.added}>
              <strong>
                {event.added ? 'Added to' : 'Removed from'}: {event.segment}
              </strong>
              <p>{event.detail}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="customer-empty">
          No membership history is included for this sample customer.
        </p>
      )}
      <CustomerButton onClick={onClose}>Close</CustomerButton>
    </Modal>
  );
}

import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
export function PaymentDeleteDialog({
  record,
  onClose,
  onConfirm,
}: {
  record: { id: string; merchant: string };
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      title="Remove sample record?"
      description="This only hides the row in the current frontend preview. No transaction, settlement, refund, chargeback or database record will be deleted."
      onClose={onClose}
      className="ap-refund-modal ap-delete-modal"
    >
      <p>
        {record.id} · {record.merchant}
      </p>
      <footer>
        <Button className="ap-button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button className="ap-button ap-primary" onClick={onConfirm}>
          Remove sample
        </Button>
      </footer>
    </Modal>
  );
}

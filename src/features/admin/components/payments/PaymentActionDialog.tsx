import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import type { FailedPayment } from '../../types/payment-operations';
export function PaymentActionDialog({
  record,
  cancel,
  onClose,
  onConfirm,
}: {
  record: FailedPayment;
  cancel: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const title = cancel ? 'Cancel retry' : 'Retry payment';
  return (
    <Modal
      title={title}
      description={`${record.id} · ${record.merchant}`}
      onClose={onClose}
      className="ap-refund-modal"
    >
      <p className="ap-action-explanation">
        This changes the sample retry status in this browser only. No payment
        will be attempted, cancelled or scheduled.
      </p>
      <footer className="ap-modal-actions">
        <Button variant="secondary" className="ap-button" onClick={onClose}>
          Keep current status
        </Button>
        <Button className="ap-button ap-primary" onClick={onConfirm}>
          {title}
        </Button>
      </footer>
    </Modal>
  );
}

import { X } from 'lucide-react';
export function PaymentNotice({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  return message ? (
    <p className="ap-notice" role="status">
      {message}
      <button
        type="button"
        className="ap-icon-button"
        aria-label="Dismiss payments notification"
        onClick={onClose}
      >
        <X size={18} />
      </button>
    </p>
  ) : null;
}

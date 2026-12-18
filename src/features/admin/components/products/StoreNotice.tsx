import { X } from 'lucide-react';
import { useStore } from '../../lib/store-context';
export function StoreNotice() {
  const { notice, setNotice } = useStore();
  return notice ? (
    <p className="ap-notice" role="status">
      {notice}
      <button
        type="button"
        className="ap-icon-button"
        aria-label="Dismiss store notification"
        onClick={() => setNotice('')}
      >
        <X size={18} />
      </button>
    </p>
  ) : null;
}

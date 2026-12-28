export function StoreBadge({ status }: { status: string }) {
  const text = status.toLowerCase();
  const tone = [
    'active',
    'in stock',
    'paid',
    'fulfilled',
    'delivered',
    'approved',
    'restock',
  ].includes(text)
    ? 'positive'
    : ['out of stock', 'failed', 'returned', 'rejected'].includes(text)
      ? 'negative'
      : [
            'draft',
            'overstock',
            'shipped',
            'in transit',
            'refunded',
            'reserved',
          ].includes(text)
        ? 'info'
        : [
              'pending',
              'low stock',
              'requested',
              'processing',
              'partial',
              'adjustment',
            ].includes(text)
          ? 'warning'
          : 'neutral';
  return (
    <StatusBadge className="ap-badge ps-badge" tone={tone} data-tone={tone}>
      {status}
    </StatusBadge>
  );
}
import { StatusBadge } from '@/components/ui/StatusBadge';

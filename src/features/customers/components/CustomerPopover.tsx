import type { ComponentProps } from 'react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
export function CustomerPopover({
  className = '',
  ...props
}: ComponentProps<typeof AnchoredPopover>) {
  return (
    <AnchoredPopover
      {...props}
      className={`customer-floating ${className}`}
      closeButtonClassName="md-icon-button"
    />
  );
}

import type { ComponentProps } from 'react';
import './status-badge.css';

export type StatusTone =
  'positive' | 'negative' | 'warning' | 'info' | 'neutral';

export function StatusBadge({
  tone = 'neutral',
  className = '',
  ...props
}: ComponentProps<'span'> & { tone?: StatusTone }) {
  return (
    <span
      {...props}
      className={`ui-status-badge ${className}`}
      data-status-tone={tone}
    />
  );
}

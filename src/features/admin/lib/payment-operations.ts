import type {
  PendingPayment,
  ThresholdMinutes,
} from '../types/payment-operations';

export function formatPendingTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}h${rest ? ` ${String(rest).padStart(2, '0')} min` : ''}`;
}
export function formatResolution(minutes: number): string {
  return minutes < 60
    ? `~${minutes} min`
    : `~${minutes / 60} ${minutes === 60 ? 'hour' : 'hours'}`;
}
export function applyPendingFlags(
  records: readonly PendingPayment[],
  threshold: ThresholdMinutes,
  overrides: ReadonlyMap<string, ThresholdMinutes>,
  manual: ReadonlySet<string>,
): PendingPayment[] {
  return records.map((row) => {
    const limit = overrides.get(row.id) ?? threshold;
    return {
      ...row,
      status:
        manual.has(row.id) || (limit > 0 && row.pendingMinutes > limit)
          ? 'Flagged'
          : 'Pending',
    };
  });
}

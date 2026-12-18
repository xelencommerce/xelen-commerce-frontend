import { CalendarDays } from 'lucide-react';
import { monthLabel, monthRange } from '../../lib/extended-payment-reports';
import type { ReportRange } from '../../types/payment-reports';
export function ReportMonthControl({
  value,
  onChange,
}: {
  value: string;
  onChange: (range: ReportRange) => void;
}) {
  return (
    <label className="ap-report-date ap-button">
      <CalendarDays size={20} />
      <span>{monthLabel(value)}</span>
      <input
        type="month"
        aria-label="Report month"
        value={value}
        onChange={(event) => {
          const range = monthRange(event.target.value);
          if (range) onChange(range);
        }}
      />
    </label>
  );
}

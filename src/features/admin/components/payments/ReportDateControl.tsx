import { CalendarDays } from 'lucide-react';
import { paymentDate } from '../../lib/payments';
export function ReportDateControl({
  value,
  onChange,
}: {
  value: string;
  onChange: (date: string) => void;
}) {
  return (
    <label className="ap-report-date ap-button">
      <CalendarDays size={20} />
      <span>{paymentDate(value)}</span>
      <input
        type="date"
        aria-label="Daily report date"
        value={value}
        required
        onChange={(event) => {
          const date = event.target.value;
          if (/^\d{4}-\d{2}-\d{2}$/.test(date)) onChange(date);
        }}
      />
    </label>
  );
}

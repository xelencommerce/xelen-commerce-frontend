import { useCallback, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import {
  reportDisplayDate,
  reportRangeLabel,
} from '../../lib/extended-payment-reports';
import type { ReportRange } from '../../types/payment-reports';
export function ReportRangeControl({
  value,
  onChange,
  singleDate = false,
}: {
  singleDate?: boolean;
  value: ReportRange;
  onChange: (value: ReportRange) => void;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="ap-report-date ap-button"
        aria-label="Report date range"
        aria-expanded={open}
        aria-haspopup="dialog"
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
        onClick={() => setOpen((value) => !value)}
      >
        <CalendarDays size={20} />
        {singleDate ? reportDisplayDate(value.end) : reportRangeLabel(value)}
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title="Report period"
          onClose={close}
          width={349}
          className="ap-popover ap-report-period"
        >
          <div
            onKeyDownCapture={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close();
              }
            }}
          >
            <DateRangePicker
              value={value}
              today="2027-07-15"
              onClose={close}
              onApply={(range) => {
                onChange(range);
                close();
              }}
            />
          </div>
        </AnchoredPopover>
      )}
    </>
  );
}

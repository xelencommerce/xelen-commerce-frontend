import { DateRangePicker as SharedDateRangePicker } from '@/components/common/DateRangePicker';
import type { DateRange } from '@/utils/date-range';
import { DEMO_TODAY } from '../../lib/dashboard-dates';
export function DateRangePicker(props: {
  value: DateRange;
  onApply: (value: DateRange) => void;
  onClose: () => void;
  today?: string | undefined;
}) {
  return <SharedDateRangePicker {...props} today={props.today ?? DEMO_TODAY} />;
}

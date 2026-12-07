import { presetRange as sharedPresetRange } from '@/utils/date-range';
import type { DatePreset, DateRange } from '@/utils/date-range';
export {
  parseDate,
  isoDate,
  addDays,
  validDate,
  validRange,
  displayDate,
  calendarDays,
  moveMonth,
} from '@/utils/date-range';
export const DEMO_TODAY = '2027-10-24';
export function presetRange(
  preset: Exclude<DatePreset, 'custom'>,
  today = DEMO_TODAY,
): DateRange {
  return sharedPresetRange(preset, today);
}

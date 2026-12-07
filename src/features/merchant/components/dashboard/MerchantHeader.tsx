import { useCallback, useState } from 'react';
import { Bell, CalendarDays, SlidersHorizontal } from 'lucide-react';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import {
  displayDate,
  previousRange,
  presetRange,
  type DatePreset,
  type DateRange,
} from '@/utils/date-range';
import { MerchantMenuButton } from './MerchantShell';
import { MerchantButton, Toggle } from './Primitives';
export function MerchantHeader({
  onMenu,
  onNotifications,
  onCustomize,
  compare,
  onCompare,
  preset,
  range,
  onRange,
  readOnly = false,
}: {
  onMenu: () => void;
  onNotifications: () => void;
  onCustomize: () => void;
  compare: boolean;
  onCompare: (value: boolean) => void;
  preset: DatePreset;
  range: DateRange;
  onRange: (range: DateRange, preset: DatePreset) => void;
  readOnly?: boolean;
}) {
  const [calendar, setCalendar] = useState(false);
  const close = useCallback(() => setCalendar(false), []);
  const prior = previousRange(range);
  return (
    <>
      <header className="md-header">
        <div className="md-heading">
          <MerchantMenuButton onClick={onMenu} />
          <div>
            <div className="md-heading-title">
              <h1>Dashboard</h1>
              <span
                className="md-sample-label"
                title="Fixed Figma reference figures. Date selection does not change sample data."
              >
                Sample data
              </span>
            </div>
            <p>Here’s how your store is doing today.</p>
          </div>
        </div>
        <div className="md-header-actions">
          <label className="md-compare">
            Compare
            <Toggle
              label="Compare reporting periods"
              checked={compare}
              onChange={onCompare}
            />
          </label>
          <div className="md-date-control" data-date-range-control>
            <div
              role="group"
              aria-label="Dashboard period"
              className="md-periods"
            >
              {(['today', 'weekly', 'monthly', 'custom'] as const).map(
                (item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={preset === item}
                    aria-haspopup={item === 'custom' ? 'dialog' : undefined}
                    aria-expanded={item === 'custom' ? calendar : undefined}
                    onClick={() => {
                      if (item === 'custom') setCalendar((value) => !value);
                      else {
                        close();
                        onRange(presetRange(item), item);
                      }
                    }}
                  >
                    {item[0]!.toUpperCase() + item.slice(1)}
                  </button>
                ),
              )}
            </div>
            {preset === 'custom' && (
              <span className="md-selected-range">
                {displayDate(range.start)} – {displayDate(range.end)}
              </span>
            )}
            {calendar && (
              <DateRangePicker
                value={range}
                onApply={(value) => {
                  onRange(value, 'custom');
                  close();
                }}
                onClose={close}
              />
            )}
          </div>
          <MerchantButton disabled={readOnly} onClick={onCustomize}>
            <SlidersHorizontal size={20} />
            Customize
          </MerchantButton>
          <button
            type="button"
            className="md-notifications"
            aria-label="Notifications"
            onClick={onNotifications}
          >
            <Bell size={22} />
          </button>
        </div>
      </header>
      {compare && (
        <div
          className="md-comparison"
          role="region"
          aria-label="Comparison periods"
        >
          <CalendarDays size={20} />
          <span>
            Current:{' '}
            <strong>
              {displayDate(range.start)} – {displayDate(range.end)}
            </strong>
          </span>
          <span>vs</span>
          <span>
            Previous:{' '}
            <strong>
              {displayDate(prior.start)} – {displayDate(prior.end)}
            </strong>
          </span>
          <div>
            <span>Improvement</span>
            <span>Improvement</span>
            <span>Decline</span>
          </div>
        </div>
      )}
    </>
  );
}

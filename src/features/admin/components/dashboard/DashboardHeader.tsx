import { useCallback, useState } from 'react';
import { Bell, Menu, List, LayoutGrid } from 'lucide-react';
import { DateRangePicker } from './DateRangePicker';
import { displayDate, presetRange } from '../../lib/dashboard-dates';
import type { DatePreset, DateRange } from '../../types/dashboard';

export function DashboardHeader({
  preset,
  range,
  onRangeChange,
  onMenu,
  onNotifications,
  navigationOpen,
  today,
  view,
  onViewChange,
  sample = false,
  greeting = 'Good morning, Olaf. Here’s your platform today.',
  title = 'Master dashboard',
}: {
  preset: DatePreset;
  range: DateRange;
  onRangeChange: (range: DateRange, preset: DatePreset) => void;
  onMenu: () => void;
  onNotifications: () => void;
  navigationOpen: boolean;
  today?: string;
  view?: 'v1' | 'bento';
  onViewChange?: (view: 'v1' | 'bento') => void;
  sample?: boolean;
  greeting?: string;
  title?: string;
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const closeCalendar = useCallback(() => setCalendarOpen(false), []);
  return (
    <header className="dashboard-header">
      <div className="dashboard-title">
        <button
          type="button"
          className="dashboard-icon-button dashboard-mobile-menu"
          aria-label="Open admin navigation"
          aria-controls="super-admin-navigation"
          aria-expanded={navigationOpen}
          onClick={onMenu}
        >
          <Menu size={22} />
        </button>
        <div>
          <div className="dashboard-heading-row">
            <h1>{title}</h1>
            {sample && (
              <span
                className="dashboard-sample-label"
                title="Fixed Figma figures. Date selection will affect data after API integration."
              >
                Sample data
              </span>
            )}
          </div>
          <p>{greeting}</p>
        </div>
      </div>
      <div className="dashboard-header-actions">
        {view && onViewChange && (
          <div
            className="dashboard-layout-switch"
            role="group"
            aria-label="Dashboard layout"
          >
            <button
              type="button"
              aria-label="V1 — List layout"
              aria-pressed={view === 'v1'}
              title="V1 — List layout"
              onClick={() => onViewChange('v1')}
            >
              <List size={18} />
              <span>V1</span>
            </button>
            <button
              type="button"
              aria-label="V2 — Bento layout"
              aria-pressed={view === 'bento'}
              title="V2 — Bento layout"
              onClick={() => onViewChange('bento')}
            >
              <LayoutGrid size={18} />
              <span>V2</span>
            </button>
          </div>
        )}
        <div className="dashboard-date-control">
          <div
            role="group"
            aria-label="Dashboard period"
            className="dashboard-periods"
          >
            {(['today', 'weekly', 'monthly', 'custom'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={preset === item}
                aria-expanded={item === 'custom' ? calendarOpen : undefined}
                aria-haspopup={item === 'custom' ? 'dialog' : undefined}
                onClick={() => {
                  if (item === 'custom') setCalendarOpen((open) => !open);
                  else {
                    closeCalendar();
                    onRangeChange(presetRange(item, today), item);
                  }
                }}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <p className="dashboard-current-range">
              {displayDate(range.start)} – {displayDate(range.end)}
            </p>
          )}
          {calendarOpen && (
            <DateRangePicker
              value={range}
              today={today}
              onClose={closeCalendar}
              onApply={(next) => {
                onRangeChange(next, 'custom');
                closeCalendar();
              }}
            />
          )}
        </div>
        <button
          type="button"
          className="dashboard-icon-button dashboard-notifications"
          aria-label="Notifications"
          onClick={onNotifications}
        >
          <Bell size={22} strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}

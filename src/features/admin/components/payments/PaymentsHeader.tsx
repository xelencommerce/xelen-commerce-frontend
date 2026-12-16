import { DashboardHeader } from '../dashboard/DashboardHeader';
import { PAYMENTS_REFERENCE_TODAY } from '../../data/payments';
import type { DatePreset, DateRange } from '../../types/dashboard';
import type { PaymentSection } from '../../types/payment-operations';

const sections: { label: string; tab?: PaymentSection }[] = [
  { label: 'Ledger', tab: 'ledger' },
  { label: 'Settlements', tab: 'settlements' },
  { label: 'Pending', tab: 'pending' },
  { label: 'Refunds', tab: 'refunds' },
  { label: 'Chargebacks', tab: 'chargebacks' },
  { label: 'Failed', tab: 'failed' },
  { label: 'Risk Monitoring', tab: 'risk' },
  { label: 'Reporting', tab: 'reporting' },
];
export function PaymentsHeader({
  tab,
  preset,
  range,
  navigationOpen,
  onMenu,
  onUnavailable,
  onRangeChange,
  onTabChange,
}: {
  tab: PaymentSection;
  preset: DatePreset;
  range: DateRange;
  navigationOpen: boolean;
  onMenu: () => void;
  onUnavailable: (title: string) => void;
  onRangeChange: (range: DateRange, preset: DatePreset) => void;
  onTabChange: (tab: PaymentSection) => void;
}) {
  return (
    <>
      <DashboardHeader
        title="Payments & Finances"
        greeting="Track every transaction, settlement and dispute across the platform."
        sample
        navigationOpen={navigationOpen}
        onMenu={onMenu}
        onNotifications={() => onUnavailable('Notifications')}
        today={PAYMENTS_REFERENCE_TODAY}
        preset={preset}
        range={range}
        onRangeChange={onRangeChange}
      />
      <nav className="ap-tabs" aria-label="Payments and finance sections">
        {sections.map((section) => (
          <button
            key={section.label}
            type="button"
            aria-current={section.tab === tab ? 'page' : undefined}
            onClick={() =>
              section.tab
                ? onTabChange(section.tab)
                : onUnavailable(section.label)
            }
          >
            {section.label}
          </button>
        ))}
      </nav>
    </>
  );
}

import '@/components/common/workspace.css';
import { useState } from 'react';
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Menu } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/features/auth';
import bell from '@/assets/icons/workspace/bell-unread.svg';
import search from '@/assets/icons/workspace/search.svg';
import check from '@/assets/icons/workspace/check.svg';
import volume from '@/assets/icons/workspace/volume.svg';
import suspicious from '@/assets/icons/workspace/suspicious.svg';
import chargeback from '@/assets/icons/workspace/chargeback.svg';
import payment from '@/assets/icons/workspace/payment.svg';
import kyc from '@/assets/icons/workspace/kyc.svg';
import settlement from '@/assets/icons/workspace/settlement.svg';
import refund from '@/assets/icons/workspace/refund.svg';
import suspend from '@/assets/icons/workspace/suspend.svg';
import upgrade from '@/assets/icons/workspace/upgrade.svg';
import '../styles/notifications.css';

const adminFeed = [
  [
    'GlobalTech Inc.',
    'Volume Spike',
    'Unusual transaction volume detected in high-risk region',
    '2m ago',
    volume,
    'Critical',
  ],
  [
    '#TX-902341',
    'Suspicious Pattern',
    'Multiple failed attempts from suspicious IP address',
    '15m ago',
    suspicious,
    'Critical',
  ],
  [
    'Boutique Flora',
    'Chargeback',
    'Chargeback rate exceeded 1% threshold',
    '1h ago',
    chargeback,
    'High',
  ],
  [
    '#TX-802312',
    'Transaction',
    'High-value transaction requires manual approval',
    '3h ago',
    payment,
    'High',
  ],
  [
    'QuickShip Ltd',
    'KYC',
    'Recurring KYC document expiry notice',
    '5h ago',
    kyc,
  ],
  [
    'Urban Luxe',
    'Settlement',
    'Settlement delay exceeding 48-hour window',
    '6h ago',
    settlement,
  ],
  [
    '#TX-441998',
    'Refund',
    'Refund request pending review for 72+ hours',
    '8h ago',
    refund,
  ],
  [
    'Zenith Gadgets',
    'Suspended',
    'Merchant account suspended',
    '1d ago',
    suspend,
  ],
  [
    'Urban Outfitters Plus',
    'Upgraded',
    'Plan upgraded to Scale',
    '1d ago',
    upgrade,
  ],
] as const;
export function Notifications({ onMenu }: { onMenu: () => void }) {
  const { user, snapshot } = useAuth();
  const client = useQueryClient();
  const key = ['notification-reads', user?.id, snapshot.generation];
  const { data: read = [] } = useQuery<string[]>({
    queryKey: key,
    initialData: [],
    queryFn: skipToken,
    meta: { protected: true },
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const [query, setQuery] = useState('');
  const [unread, setUnread] = useState(false);
  const dates = ['TODAY - 24 OCT 2027', 'YESTERDAY - 23 OCT 2027'];
  const items = adminFeed.map((item, i) => ({
    item,
    day: i < 7 ? 0 : 1,
    newItem: i < 5 && !read.includes(item[0]),
  }));
  const remaining = items.filter((i) => i.newItem);
  const shown = (unread ? remaining : items).filter(({ item }) =>
    item
      .slice(0, 4)
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function mark(ids: string[]) {
    client.setQueryData(key, [...new Set([...read, ...ids])]);
  }
  return (
    <div className="notice-page">
      <header>
        <button
          className="ws-mobile"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu />
        </button>
        <h1>All notifications</h1>
        {remaining.length ? (
          <span className="notice-bell">
            <img alt="Unread notifications" src={bell} />
          </span>
        ) : (
          <span className="notice-clear">
            <Bell strokeWidth={1.5} />
          </span>
        )}
      </header>
      <nav className="ws-tabs" aria-label="Notification filters">
        {['All', 'Unread'].map((name, i) => (
          <button
            key={name}
            aria-pressed={unread === Boolean(i)}
            onClick={() => setUnread(Boolean(i))}
          >
            {name} ({i ? remaining.length : items.length})
          </button>
        ))}
      </nav>
      <section className="ws-card notice-card">
        <header className="ws-toolbar">
          <div>
            <h2>Notifications</h2>
            <p aria-live="polite">
              {shown.length}{' '}
              {shown.length === 1 ? 'notification' : 'notifications'}
            </p>
          </div>
          <label className="ws-search">
            <img src={search} alt="" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search notifications"
              placeholder="Search notifications..."
            />
          </label>
          <button
            className="ws-btn"
            disabled={!remaining.length}
            onClick={() => {
              mark(remaining.map((n) => n.item[0]));
              setUnread(false);
            }}
          >
            <img src={check} alt="" />
            Mark all as read
          </button>
        </header>
        {dates.map((date, i) => {
          const group = shown.filter((n) => n.day === i);
          return (
            group.length > 0 && (
              <section key={date} className="notice-group">
                <h3>{date}</h3>
                {group.map(
                  ({
                    item: [name, type, description, time, Icon, level],
                    newItem,
                  }) => (
                    <button
                      type="button"
                      key={name}
                      className="notice-row"
                      aria-label={
                        name + ' ' + type + (newItem ? ' unread' : '')
                      }
                      disabled={!newItem}
                      onClick={() => mark([name])}
                    >
                      <span className="notice-icon">
                        <img src={Icon} alt="" />
                      </span>
                      <span className="notice-body">
                        <strong>
                          {name} <StatusBadge>{type}</StatusBadge>
                        </strong>
                        <span>{description}</span>
                      </span>
                      {level && (
                        <StatusBadge
                          tone={level === 'Critical' ? 'negative' : 'warning'}
                        >
                          {level}
                        </StatusBadge>
                      )}
                      <time>{time}</time>
                      {newItem && <i />}
                    </button>
                  ),
                )}
              </section>
            )
          );
        })}
        {!shown.length && (
          <p className="ws-empty" role="status">
            {query ? 'No results found.' : 'No unread notifications.'}
          </p>
        )}
      </section>
    </div>
  );
}

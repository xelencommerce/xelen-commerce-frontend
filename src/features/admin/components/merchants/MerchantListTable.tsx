import { StatusBadge } from '@/components/ui/StatusBadge';
import { useCallback, useRef, useState } from 'react';
import { ArrowDownUp, Download, Eye, Flag, MoreVertical } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { MerchantListCheck } from './MerchantListControls';
import type { MerchantListItem, MerchantSort } from '../../types/merchant-list';
function Actions({
  merchant,
  onView,
  onExport,
  onFlag,
}: {
  merchant: MerchantListItem;
  onView: () => void;
  onExport: () => void;
  onFlag: () => void;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="aml-icon-button"
        aria-label={`Actions for ${merchant.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreVertical size={23} />
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title={`Actions for ${merchant.name}`}
          width={242}
          offset={2}
          menu
          onClose={close}
          className="aml-popover aml-row-menu"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onView();
            }}
          >
            <Eye size={24} />
            <span>View</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onExport();
            }}
          >
            <Download size={24} />
            <span>Export Merchant Data</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onFlag();
            }}
          >
            <Flag size={24} />
            <span>Flag for Review</span>
          </button>
        </AnchoredPopover>
      )}
    </>
  );
}
export function MerchantListTable({
  merchants,
  selected,
  onSelect,
  onSelectPage,
  sort,
  onSort,
  onView,
  onExport,
  onFlag,
  flags,
}: {
  merchants: MerchantListItem[];
  selected: Set<string>;
  onSelect: (id: string, selected: boolean) => void;
  onSelectPage: (selected: boolean) => void;
  sort: MerchantSort | null;
  onSort: (key: MerchantSort['key']) => void;
  onView: (merchant: MerchantListItem) => void;
  onExport: (merchants: MerchantListItem[]) => void;
  onFlag: (merchants: MerchantListItem[]) => void;
  flags: Set<string>;
}) {
  const count = merchants.filter((item) => selected.has(item.id)).length;
  const heading = (label: string, key: MerchantSort['key']) => (
    <th
      scope="col"
      aria-sort={
        sort?.key === key
          ? sort.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
    >
      <button type="button" onClick={() => onSort(key)}>
        {label}
        <ArrowDownUp size={16} aria-hidden />
      </button>
    </th>
  );
  return (
    <div
      className="aml-table-scroll"
      tabIndex={0}
      role="region"
      aria-label="Merchant management table"
    >
      <table className="aml-table">
        <caption className="sr-only">
          Fixed sample merchant records. No real merchant accounts are changed
          by this table.
        </caption>
        <colgroup>
          <col style={{ width: 44 }} />
          <col />
          <col className="aml-business-col" />
          <col style={{ width: 130 }} />
          <col style={{ width: 120 }} />
          <col style={{ width: 100 }} />
          <col style={{ width: 152 }} />
          <col className="aml-date-col" />
          <col style={{ width: 48 }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">
              <MerchantListCheck
                label="Select all merchants on this page"
                checked={merchants.length > 0 && count === merchants.length}
                mixed={count > 0 && count < merchants.length}
                onChange={onSelectPage}
              />
            </th>
            {heading('Merchant name', 'name')}
            <th scope="col">Business type</th>
            <th scope="col">Status</th>
            <th scope="col">Subscription</th>
            {heading('Risk score', 'risk')}
            <th scope="col">Connected channels</th>
            {heading('Date joined', 'joinedAt')}
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {merchants.map((merchant) => (
            <tr key={merchant.id} data-selected={selected.has(merchant.id)}>
              <td>
                <MerchantListCheck
                  label={`Select ${merchant.name}`}
                  checked={selected.has(merchant.id)}
                  onChange={(value) => onSelect(merchant.id, value)}
                />
              </td>
              <td>
                <button
                  type="button"
                  className="aml-name"
                  onClick={() => onView(merchant)}
                >
                  {merchant.name}
                </button>
                {flags.has(merchant.id) && (
                  <Flag
                    className="aml-flag-marker"
                    size={14}
                    aria-label="Sample review flag"
                  />
                )}
              </td>
              <td>{merchant.businessType}</td>
              <td>
                <StatusBadge
                  className="aml-badge"
                  data-status={merchant.status}
                  tone={
                    merchant.status === 'Verified'
                      ? 'positive'
                      : merchant.status === 'Under Review'
                        ? 'info'
                        : merchant.status === 'Pending'
                          ? 'warning'
                          : 'negative'
                  }
                >
                  {merchant.status}
                </StatusBadge>
              </td>
              <td>{merchant.plan}</td>
              <td className="aml-risk">
                {merchant.risk === null ? '—' : merchant.risk.toFixed(1)}{' '}
                <span data-level={merchant.riskLevel ?? undefined}>
                  {merchant.riskLevel}
                </span>
              </td>
              <td>{merchant.connectedChannels}</td>
              <td>
                <time dateTime={merchant.joinedAt}>
                  {new Intl.DateTimeFormat('en-US', {
                    month: 'short',
                    day: '2-digit',
                    year: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(merchant.joinedAt + 'T00:00:00Z'))}
                </time>
              </td>
              <td className="aml-actions">
                <Actions
                  merchant={merchant}
                  onView={() => onView(merchant)}
                  onExport={() => onExport([merchant])}
                  onFlag={() => onFlag([merchant])}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

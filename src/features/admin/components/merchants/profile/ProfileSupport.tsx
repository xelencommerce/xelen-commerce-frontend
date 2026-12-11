import { useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { MerchantListCheck } from '../MerchantListControls';
import { ProfileBadge, ProfileCard } from './ProfilePrimitives';
import type { ProfileTicket } from '../../../types/merchant-profile';

export function ProfileSupport({
  tickets,
  onOpen,
}: {
  tickets: ProfileTicket[];
  onOpen: (ticket: ProfileTicket) => void;
}) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(8);
  const [selected, setSelected] = useState(new Set<string>());
  const [sort, setSort] = useState<{
    key: 'opened' | 'resolved';
    asc: boolean;
  } | null>(null);
  const sorted = sort
    ? [...tickets].sort(
        (a, b) =>
          ((a[sort.key] ? Date.parse(a[sort.key]!) : 0) -
            (b[sort.key] ? Date.parse(b[sort.key]!) : 0)) *
          (sort.asc ? 1 : -1),
      )
    : tickets;
  const pages = Math.max(1, Math.ceil(tickets.length / size));
  const rows = sorted.slice((page - 1) * size, page * size);
  const selectedCount = rows.filter((item) => selected.has(item.id)).length;
  const toggle = (ids: string[], value: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      ids.forEach((id) => {
        if (value) next.add(id);
        else next.delete(id);
      });
      return next;
    });
  return (
    <ProfileCard
      title="Support History"
      className="amp-support"
      action={
        <ProfileBadge tone="blue">
          {
            tickets.filter(
              (ticket) =>
                ticket.status === 'Open' || ticket.status === 'In Progress',
            ).length
          }{' '}
          open
        </ProfileBadge>
      }
    >
      <div
        className="amp-table-scroll"
        role="region"
        tabIndex={0}
        aria-label="Support history"
      >
        <table className="amp-table amp-support-table">
          <thead>
            <tr>
              <th scope="col">
                <MerchantListCheck
                  label="Select all support tickets on this page"
                  checked={rows.length > 0 && rows.length === selectedCount}
                  mixed={selectedCount > 0 && selectedCount < rows.length}
                  onChange={(value) =>
                    toggle(
                      rows.map((item) => item.id),
                      value,
                    )
                  }
                />
              </th>
              <th scope="col">Ticket ID</th>
              <th scope="col">Subject</th>
              <th scope="col">Status</th>
              <th scope="col">Assigned agent</th>
              {(['opened', 'resolved'] as const).map((key) => (
                <th
                  key={key}
                  scope="col"
                  aria-sort={
                    sort?.key === key
                      ? sort.asc
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSort({
                        key,
                        asc: sort?.key === key ? !sort.asc : true,
                      });
                      setPage(1);
                    }}
                  >
                    {key === 'opened' ? 'Opened' : 'Resolved'}
                    <ArrowDownUp size={15} aria-hidden />
                  </button>
                </th>
              ))}
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((ticket) => (
              <tr key={ticket.id}>
                <td>
                  <MerchantListCheck
                    label={`Select ${ticket.id}`}
                    checked={selected.has(ticket.id)}
                    onChange={(value) => toggle([ticket.id], value)}
                  />
                </td>
                <td>{ticket.id}</td>
                <td>{ticket.subject}</td>
                <td>
                  <ProfileBadge
                    tone={
                      ticket.status === 'Open'
                        ? 'blue'
                        : ticket.status === 'In Progress'
                          ? 'amber'
                          : ticket.status === 'Resolved'
                            ? 'green'
                            : 'gray'
                    }
                  >
                    {ticket.status}
                  </ProfileBadge>
                </td>
                <td>{ticket.agent}</td>
                <td>{ticket.opened}</td>
                <td>{ticket.resolved ?? '—'}</td>
                <td>
                  <button
                    type="button"
                    className="aml-icon-button"
                    aria-label={`Open support ticket ${ticket.id}`}
                    onClick={() => onOpen(ticket)}
                  >
                    <ArrowRight size={22} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="aml-pagination">
        <p>
          Total items: <strong>{tickets.length}</strong>
        </p>
        <nav aria-label="Support history pagination">
          <button
            type="button"
            aria-label="Previous support page"
            disabled={page === 1}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button
              type="button"
              key={i}
              aria-label={`Support page ${i + 1}`}
              aria-current={page === i + 1 ? 'page' : undefined}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next support page"
            disabled={page === pages}
            onClick={() => setPage((value) => value + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </nav>
        <label>
          Show per page
          <select
            aria-label="Support history page size"
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[8, 10, 25].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </footer>
    </ProfileCard>
  );
}

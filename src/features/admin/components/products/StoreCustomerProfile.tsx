import { useCallback, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/common/Modal';
import sarah from '@/assets/images/products-store/store-sarah-portrait.webp';
import { StoreHeader } from './StoreHeader';
import { StoreCard, StoreFacts } from './StorePrimitives';
import { StoreNotice } from './StoreNotice';
import { StoreCustomerValue } from './StoreCustomerValue';
import { StoreCustomerPurchases } from './StoreCustomerPurchases';
import { StoreBadge } from './StoreBadge';
import { ProfileChat } from '../merchants/profile/ProfileChat';
import type { AdminShellActions } from '../AdminShell';
import { useStoreQuery } from '../../hooks/use-store-query';
import { useStore } from '../../lib/store-context';
import { storeDate } from '../../lib/products-store';
import { paymentMoney } from '../../lib/payments';
import {
  storeCustomerNotes,
  storeCustomerMessages,
  storeCustomerInternalNotes,
  storeCustomerPurchases,
} from '../../data/store-customers';
import type { StoreRow } from '../../types/products-store';
import '../../styles/merchant-list.css';
import '../../styles/merchant-profile.css';
const tags = ['High Value', 'Repeat Buyer', 'Portland Metro', 'Early Adopter'];
function CustomerTags() {
  return (
    <div className="ps-customer-tags">
      {tags.map((tag, i) => (
        <span
          key={tag}
          className="ap-badge ps-badge"
          data-tone={i === 0 ? 'positive' : i === 1 ? 'info' : 'neutral'}
        >
          {tag}
        </span>
      ))}
    </div>
  );
}
function CustomerChatSummary({ row }: { row: StoreRow }) {
  return (
    <aside className="ps-chat-summary">
      <div className="ps-chat-identity">
        <img src={sarah} alt="" />
        <h2>{row.title}</h2>
        <p>
          {row.email}
          <br />
          +1 {row.phone}
          <br />
          {row.location}
        </p>
      </div>
      <section>
        <h2>Customer Info</h2>
        <StoreFacts
          rows={[
            ['Customer since', storeDate(row.date)],
            ['Total orders', row.orders],
            ['Avg. order value', '$153.94'],
            ['Lifetime value', '$1,847.23'],
          ]}
        />
        <div className="ps-customer-tags">
          {tags.slice(0, 2).map((tag, i) => (
            <span
              className="ap-badge ps-badge"
              data-tone={i === 0 ? 'positive' : 'info'}
              key={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      </section>
      <section>
        <h2>Recent Orders</h2>
        <ul>
          {storeCustomerPurchases.slice(0, 3).map((r) => (
            <li key={r.id}>
              {r.id === 'ORD-2838' ? (
                <Link to={'/admin/products-store/orders/' + r.id}>
                  {r.id} · {paymentMoney(r.cents)}
                </Link>
              ) : (
                <span>
                  {r.id} · {paymentMoney(r.cents)}
                </span>
              )}
              <StoreBadge status={r.status} />
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Previous Conversations</h2>
        <ul>
          <li>
            <span>Shipping inquiry · Jul 2</span>
            <StoreBadge status="Resolved" />
          </li>
          <li>
            <span>Product question · Jun 5</span>
            <StoreBadge status="Resolved" />
          </li>
        </ul>
      </section>
    </aside>
  );
}
export function StoreCustomerProfile({ id }: { id: string }) {
  const state = useStoreQuery('customers');
  const { onUnavailable } = useOutletContext<AdminShellActions>();
  const { customerNotes, addCustomerNote, merchant } = useStore();
  const row = state.rows.find((r) => r.id === id);
  const known = !!row?.isReference && id === 'CUS-10482';
  const [noteOpen, setNoteOpen] = useState(false);
  const [text, setText] = useState('');
  const closeNote = useCallback(() => {
    setNoteOpen(false);
    setText('');
  }, [setNoteOpen, setText]);
  const chat = state.params.get('profile') === 'chat';
  const notes = state.params.get('conversation') === 'notes';
  const back = new URLSearchParams(state.params);
  back.set('tab', 'customers');
  back.delete('profile');
  back.delete('conversation');
  const backTo = '/admin/products-store?' + back.toString();
  const referenceNotes = known ? storeCustomerNotes : [];
  const noteRows = [...(customerNotes[id] ?? []), ...referenceNotes];
  return (
    <>
      <StoreHeader
        compact
        title={row?.title ?? 'Customer not found'}
        backTo={backTo}
        backLabel="customers"
        merchant={false}
        notifications={false}
      />
      <nav className="ap-tabs ps-tabs" aria-label="Customer profile sections">
        {['General', 'Chat'].map((label) => (
          <button
            type="button"
            key={label}
            aria-current={(label === 'Chat') === chat ? 'page' : undefined}
            onClick={() =>
              state.change({
                profile: label === 'Chat' ? 'chat' : null,
                page: state.params.get('page'),
              })
            }
          >
            {label}
          </button>
        ))}
      </nav>
      <StoreNotice />
      {!row ? (
        <section className="dashboard-card ap-empty">
          <h2>Record not found</h2>
          <Link to={backTo}>Return to customers</Link>
        </section>
      ) : (
        <>
          <div hidden={chat} className="ps-customer-general">
            <aside className="ps-order-aside">
              <StoreCard title="" className="ps-customer-identity">
                <div className="ps-order-customer">
                  {known && <img src={sarah} alt="" />}
                  <div>
                    <strong>{row.title}</strong>
                    <p>Customer · ID {row.id}</p>
                  </div>
                </div>
                <StoreFacts
                  rows={[
                    ['Email', row.email],
                    ['Phone', known ? '+1 ' + row.phone : row.phone],
                    ['Location', row.location],
                    ['Client since', storeDate(row.date)],
                  ]}
                />
                {known && (
                  <div>
                    <p className="ps-inline-empty">Segment tags</p>
                    <CustomerTags />
                  </div>
                )}
              </StoreCard>
              <StoreCard title="Recent Notes">
                {noteRows.map((note) => (
                  <article className="ps-customer-note" key={note.id}>
                    <p>{note.text}</p>
                    <footer>
                      <span>Added by {note.author}</span>
                      <time>{note.date}</time>
                    </footer>
                  </article>
                ))}
                {!noteRows.length && (
                  <p className="ps-inline-empty">
                    No notes supplied for this sample.
                  </p>
                )}
                <Button
                  className="ap-button"
                  variant="secondary"
                  onClick={() => setNoteOpen(true)}
                >
                  <Plus size={22} />
                  Add Note
                </Button>
              </StoreCard>
            </aside>
            <div className="ps-order-main">
              {known ? (
                <>
                  <StoreCustomerValue />
                  <StoreCustomerPurchases />
                </>
              ) : (
                <StoreCard title="Customer summary">
                  <StoreFacts
                    rows={[
                      ['Total orders', row.orders],
                      [
                        'Total spend',
                        row.amountCents === undefined
                          ? 'Not supplied'
                          : paymentMoney(row.amountCents),
                      ],
                      [
                        'Last purchase',
                        row.lastPurchase
                          ? storeDate(row.lastPurchase)
                          : 'Not supplied',
                      ],
                    ]}
                  />
                  <p className="ps-inline-empty">
                    Detailed analytics, purchase history and conversations were
                    not supplied for this customer.
                  </p>
                </StoreCard>
              )}
            </div>
          </div>
          <div hidden={!chat} className="ps-customer-chat">
            {known ? (
              <>
                <ProfileChat
                  key={id}
                  notes={notes}
                  onTab={(notes) =>
                    state.change({
                      profile: 'chat',
                      conversation: notes ? 'notes' : null,
                    })
                  }
                  merchantName={merchant.name}
                  onUnavailable={onUnavailable}
                  reference={{
                    name: row.title,
                    portrait: sarah,
                    description: 'Customer · ' + id + ' · ' + row.location,
                    regionLabel: 'Customer conversation',
                    messages: storeCustomerMessages,
                    notes: storeCustomerInternalNotes,
                  }}
                />
                <CustomerChatSummary row={row} />
              </>
            ) : (
              <section className="dashboard-card ap-empty">
                <h2>Conversation unavailable</h2>
                <p>No conversation reference was supplied for this customer.</p>
              </section>
            )}
          </div>
        </>
      )}
      {noteOpen && (
        <Modal
          title="Add Note"
          description="This note stays in the current sample workspace only."
          onClose={closeNote}
          className="ap-refund-modal"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              addCustomerNote(id, text.trim());
              closeNote();
            }}
          >
            <label className="ap-field">
              Note
              <textarea
                autoFocus
                className="ap-field-control"
                aria-label="Customer note"
                maxLength={2000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
              />
            </label>
            <footer>
              <Button
                className="ap-button"
                variant="secondary"
                onClick={closeNote}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="ap-button ap-primary"
                disabled={!text.trim()}
              >
                Add Note
              </Button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  );
}

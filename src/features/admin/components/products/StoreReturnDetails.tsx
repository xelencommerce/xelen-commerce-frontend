import { useCallback, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import sarah from '@/assets/images/products-store/sarah.webp';
import { StoreHeader } from './StoreHeader';
import { StoreCard, StoreFacts } from './StorePrimitives';
import { StoreBadge } from './StoreBadge';
import { StoreNotice } from './StoreNotice';
import { PaymentDataTable } from '../payments/PaymentDataTable';
import { useStoreQuery } from '../../hooks/use-store-query';
import { useStore } from '../../lib/store-context';
import { storeDate } from '../../lib/products-store';
import { orderLineItems } from '../../data/store-details';
import {
  returnConditionPhotos,
  returnTimeline,
} from '../../data/store-returns';
import { paymentMoney } from '../../lib/payments';
export function StoreReturnDetails({ id }: { id: string }) {
  const state = useStoreQuery('returns');
  const { decideReturn, returnDecisions } = useStore();
  const row = state.rows.find((r) => r.id === id);
  const known = !!row?.isReference && id === 'RTN-0341';
  const [decision, setDecision] = useState<'Approved' | 'Rejected' | null>(
    null,
  );
  const close = useCallback(() => setDecision(null), []);
  const [photo, setPhoto] = useState<number | null>(null);
  const closePhoto = useCallback(() => setPhoto(null), []);
  const params = new URLSearchParams(state.params);
  params.set('tab', 'returns');
  const backTo = '/admin/products-store?' + params.toString();
  const customerParams = new URLSearchParams();
  if (state.params.get('store'))
    customerParams.set('store', state.params.get('store')!);
  return (
    <>
      <StoreHeader
        title={'Return ' + id}
        backTo={backTo}
        backLabel="returns"
        merchant={false}
        notifications={false}
      >
        {row && (
          <>
            <Button
              variant="secondary"
              className="ap-button ps-export"
              disabled={row.status !== 'Requested'}
              onClick={() => setDecision('Rejected')}
            >
              Reject Return
            </Button>
            <Button
              className="ap-button ap-primary ps-adjust-button"
              disabled={row.status !== 'Requested'}
              onClick={() => setDecision('Approved')}
            >
              Approve Return
            </Button>
          </>
        )}
      </StoreHeader>
      <StoreNotice />
      {!row ? (
        <section className="dashboard-card ap-empty">
          <h2>Record not found</h2>
          <Link to={backTo}>Return to returns</Link>
        </section>
      ) : (
        <div className="ps-order-grid">
          <div className="ps-order-main">
            <StoreCard title="Overview">
              <div className="ps-order-summary">
                {[
                  ['Refund amount', known ? '$89.99' : '—'],
                  ['Items', known ? '1 item' : 'Not supplied'],
                  ['Status', row.status],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p>{label}</p>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <StoreFacts
                rows={[
                  ['Return ID', row.id],
                  ['Order ID', row.orderId ?? 'Not supplied'],
                  [
                    'Request date',
                    storeDate(row.date) + (known ? ' · 10:23 AM' : ''),
                  ],
                  ...(!known
                    ? [['Reason', row.reason ?? '—'] as [string, string]]
                    : []),
                ]}
              />
            </StoreCard>
            <StoreCard title="Merchant Response">
              {known ? (
                <>
                  <StoreFacts
                    rows={[
                      ['Response date', 'Jul 30, 2027 · 09:10 AM'],
                      ['Refund method', 'Original payment method'],
                      ['Replacement offered', 'Yes — ships Jul 31, 2027'],
                      ['Merchant decision', <StoreBadge status="Approved" />],
                      ['Refund amount', '$89.99'],
                    ]}
                  />
                  <div className="ps-description">
                    <p>Merchant notes</p>
                    <p>
                      Return approved. Product confirmed defective upon
                      inspection photos. Full refund authorised to the original
                      payment method, and a replacement unit will ship within 2
                      business days.
                    </p>
                  </div>
                </>
              ) : (
                <p className="ps-inline-empty">
                  No detailed merchant response supplied for this sample.
                </p>
              )}
              {returnDecisions[id] && (
                <p className="ps-inline-empty">
                  Local review: {returnDecisions[id]}. The supplied merchant
                  response above remains the reference snapshot.
                </p>
              )}
            </StoreCard>
            <StoreCard
              title="Returned Item"
              aside={
                known ? (
                  <span className="ps-neutral-tag">1 item</span>
                ) : undefined
              }
            >
              {known ? (
                <PaymentDataTable
                  label="Returned item table"
                  rows={orderLineItems.slice(0, 1)}
                  className="ps-line-items"
                  columns={[
                    {
                      label: 'SKU',
                      width: 96,
                      mono: true,
                      render: (r) => r.sku,
                    },
                    { label: 'Product name', render: (r) => r.product },
                    { label: 'Variant', width: 110, render: (r) => r.variant },
                    { label: 'Qty', width: 60, render: (r) => r.quantity },
                    {
                      label: 'Unit price',
                      width: 100,
                      mono: true,
                      render: (r) => paymentMoney(r.price),
                    },
                    {
                      label: 'Total',
                      width: 100,
                      mono: true,
                      render: (r) => paymentMoney(r.quantity * r.price),
                    },
                  ]}
                />
              ) : (
                <p>{row.title}</p>
              )}
            </StoreCard>
          </div>
          <aside className="ps-order-aside">
            <StoreCard title="Item Condition Notes">
              {known ? (
                <>
                  <div className="ps-description">
                    <p>Condition</p>
                    <p>Damaged — left ear cup not producing sound</p>
                  </div>
                  <div className="ps-description">
                    <p>Photos attached</p>
                    <p>3 images</p>
                  </div>
                  <div className="ps-condition-photos">
                    {returnConditionPhotos.map((src, i) => (
                      <button
                        type="button"
                        key={src}
                        aria-label={`View condition photo ${i + 1}`}
                        onClick={() => setPhoto(i)}
                      >
                        <img
                          src={src}
                          alt={`Headphone condition photo ${i + 1}`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="ps-description">
                    <p>Inspector notes</p>
                    <p>
                      Confirmed defect in the left audio driver. Product is
                      within the warranty period, with no signs of physical
                      damage or misuse.
                    </p>
                  </div>
                </>
              ) : (
                <p>Condition photos and inspection notes were not supplied.</p>
              )}
            </StoreCard>
            <StoreCard title="Customer">
              <div className="ps-order-customer">
                {known && <img src={sarah} alt="" />}
                <div>
                  <strong>{row.customer}</strong>
                  <p>
                    {known ? 'sarah.johnson@email.com' : 'Email not supplied'}
                  </p>
                </div>
              </div>
              {known && (
                <Link
                  className="ps-customer-link"
                  to={
                    '/admin/products-store/customers/CUS-10482?' +
                    customerParams.toString()
                  }
                >
                  View customer profile
                  <ArrowRight size={23} />
                </Link>
              )}
            </StoreCard>
            <StoreCard title="Return Timeline">
              {known ? (
                <ol className="ps-order-timeline ps-return-timeline">
                  {returnTimeline.map((item) => (
                    <li key={item.title} data-state={item.state}>
                      <strong>{item.title}</strong>
                      <span>{item.date}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>No detailed timeline supplied.</p>
              )}
            </StoreCard>
          </aside>
        </div>
      )}
      {decision && (
        <Modal
          title={
            decision === 'Approved'
              ? 'Approve sample return?'
              : 'Reject sample return?'
          }
          description="This changes the sample status for this visit only. No refund, shipping label or customer notification is issued."
          onClose={close}
          className="ap-refund-modal"
        >
          <p>
            {id} · {row?.customer}
          </p>
          <footer>
            <Button className="ap-button" variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              className="ap-button ap-primary"
              onClick={() => {
                decideReturn(id, decision);
                close();
              }}
            >
              Confirm sample{' '}
              {decision === 'Approved' ? 'approval' : 'rejection'}
            </Button>
          </footer>
        </Modal>
      )}
      {photo !== null && (
        <Modal
          title={`Condition photo ${photo + 1}`}
          description="Figma reference image; no customer upload is connected."
          onClose={closePhoto}
          className="ap-refund-modal"
        >
          <img
            className="ps-condition-preview"
            src={returnConditionPhotos[photo]}
            alt={`Headphone condition photo ${photo + 1}`}
          />
        </Modal>
      )}
    </>
  );
}

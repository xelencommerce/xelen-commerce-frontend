import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import emmaAvatar from '@/assets/images/customers/emma-wilson.png';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useCustomers } from '../lib/customer-context';
import { useCustomerWorkspace } from '../lib/use-customer-workspace';
import { customerDate } from '../lib/customer-data';
import { CustomerHeader } from '../components/CustomerUi';
import { CustomerHistory } from '../components/CustomerHistory';
import { CustomerNotes } from '../components/CustomerNotes';
import { CustomerValue } from '../components/CustomerValue';
import { CustomerPurchases } from '../components/CustomerPurchases';
import type { Customer } from '../types/customer';
function returnPath(state: unknown, basePath: string): string {
  if (
    state &&
    typeof state === 'object' &&
    'from' in state &&
    typeof state.from === 'string' &&
    (state.from === basePath || state.from.startsWith(basePath + '?')) &&
    !state.from.includes('#')
  )
    return state.from;
  return basePath;
}
function Profile({ customer }: { customer: Customer }) {
  const { onMenu, onAction, readOnly, basePath } = useCustomerWorkspace();
  const location = useLocation();
  const [history, setHistory] = useState(false);
  const close = useCallback(() => setHistory(false), []);
  const reference = Boolean(customer.referenceProfile);
  useEffect(() => {
    document.title = `${customer.name} | Customers | Xelen Commerce`;
  }, [customer.name]);
  return (
    <>
      <Link className="customer-back" to={returnPath(location.state, basePath)}>
        <ArrowLeft size={23} />
        Go back
      </Link>
      <CustomerHeader
        title="Customer Details"
        onMenu={onMenu}
        onNotifications={() => onAction('Notifications')}
      />
      <div className="customer-profile-grid">
        <div className="customer-profile-left">
          <section className="customer-profile-card customer-details">
            <header>
              {reference ? (
                <img
                  src={emmaAvatar}
                  width={40}
                  height={40}
                  alt="Emma Wilson"
                />
              ) : (
                <span className="customer-initials">
                  {customer.name
                    .split(' ')
                    .slice(0, 2)
                    .map((value) => value[0])
                    .join('')}
                </span>
              )}
              <h2>{customer.name}</h2>
              <button
                type="button"
                disabled={readOnly}
                className="md-icon-button"
                aria-label={`Message ${customer.name}`}
                onClick={() =>
                  onAction(
                    'Customer message',
                    'Messaging is not available for sample customers. No message was sent.',
                  )
                }
              >
                <MessageCircle size={22} />
              </button>
            </header>
            <dl>
              <div>
                <dt>Email</dt>
                <dd>{customer.email}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{customer.phone}</dd>
              </div>
              <div>
                <dt>Shipping addresses</dt>
                <dd>
                  {reference ? (
                    <ol>
                      <li>1. 42 Commerce Street, London, UK</li>
                      <li>2. 20 Albyn Street, London, UK</li>
                      <li>3. 84 Birch Grove Street, Oxford, UK</li>
                    </ol>
                  ) : (
                    'No addresses included in this sample.'
                  )}
                </dd>
              </div>
              <div>
                <dt>Account created</dt>
                <dd>
                  {reference ? customerDate('2026-01-12') : 'Unavailable'}
                </dd>
              </div>
              <div>
                <dt>Source channel</dt>
                <dd>{reference ? 'Social Referral' : 'Unavailable'}</dd>
              </div>
              <div>
                <dt>Segment tags</dt>
                <dd className="customer-profile-tags">
                  {customer.segments.map((segment, index) => (
                    <span
                      key={segment}
                      className="customer-tag"
                      data-tone={
                        reference
                          ? index === 0
                            ? 'positive'
                            : index === 1
                              ? 'info'
                              : undefined
                          : undefined
                      }
                    >
                      {segment}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              className="customer-text-button"
              onClick={() => setHistory(true)}
            >
              Open Segment Tags History <ArrowRight size={23} />
            </button>
          </section>
          <CustomerNotes customerId={customer.id} readOnly={readOnly} />
        </div>
        <div className="customer-profile-right">
          <CustomerValue reference={reference} />
          <CustomerPurchases reference={reference} />
        </div>
      </div>
      {history && <CustomerHistory reference={reference} onClose={close} />}
    </>
  );
}
export function CustomerProfilePage() {
  const { customerId } = useParams();
  const { basePath } = useCustomerWorkspace();
  const { customers } = useCustomers();
  const customer = customers.find((value) => value.id === customerId);
  if (!customer)
    return (
      <div className="customer-not-found">
        <ErrorState
          title="Customer not found"
          description="This customer is not included in the sample data."
        />
        <Link to={basePath}>Return to customers</Link>
      </div>
    );
  return <Profile key={customer.id} customer={customer} />;
}

import { useCallback, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Diamond,
  Eye,
  Link as LinkIcon,
  Mail,
  QrCode,
  Store,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import storeMark from '@/assets/images/merchant/store-mark.png';
import instagram from '@/assets/images/merchant/instagram.png';
import tiktok from '@/assets/images/merchant/tiktok.png';
import whatsapp from '@/assets/images/merchant/whatsapp.png';
import storeQr from '@/assets/images/merchant/store-link-qr.svg';
import {
  channelPerformance,
  sampleBusiness,
} from '../../data/dashboard-fixtures';
import { Badge, MerchantButton, MerchantCard, Trend } from './Primitives';
import type { SampleAction } from '../../types/dashboard';
import { ChangePlanDialog } from './ChangePlanDialog';
export function ChannelIcon({ name }: { name: string }) {
  const asset =
    name === 'instagram'
      ? instagram
      : name === 'tiktok'
        ? tiktok
        : name === 'whatsapp'
          ? whatsapp
          : null;
  if (asset)
    return (
      <img
        className="md-channel-icon"
        src={asset}
        alt=""
        width={20}
        height={20}
      />
    );
  if (name === 'facebook')
    return (
      <span className="md-facebook">
        <span aria-hidden="true" className="md-facebook-letter">
          f
        </span>
      </span>
    );
  const Icon = name === 'email' ? Mail : name === 'store' ? Store : LinkIcon;
  return <Icon size={20} aria-hidden="true" className="md-channel-icon" />;
}
export function BusinessSummary({
  onAction,
  readOnly,
}: {
  onAction: SampleAction;
  readOnly: boolean;
}) {
  const [planOpen, setPlanOpen] = useState(false);
  const closePlan = useCallback(() => setPlanOpen(false), []);
  return (
    <>
      <MerchantCard className="md-business-card">
        <div className="md-business-top">
          <img
            src={storeMark}
            width={56}
            height={56}
            alt="Apex Retail sample store"
          />
          <div>
            <h2>
              {sampleBusiness.name}
              <Badge tone="positive">Verified</Badge>
            </h2>
            <p>
              Account ID: {sampleBusiness.accountId} · {sampleBusiness.industry}
            </p>
          </div>
          <MerchantButton disabled={readOnly} onClick={() => setPlanOpen(true)}>
            <Diamond size={20} />
            Subscription
          </MerchantButton>
        </div>
        <dl className="md-subscription">
          <div>
            <dt>Current plan</dt>
            <dd>
              <span className="md-subscription-plan">
                <Diamond size={20} />
                {sampleBusiness.plan}
              </span>
            </dd>
          </div>
          <div>
            <dt>Subscription status</dt>
            <dd>
              <span className="md-status-dot" />
              {sampleBusiness.status}
            </dd>
          </div>
          <div>
            <dt>Billing period</dt>
            <dd>{sampleBusiness.billing}</dd>
          </div>
          <div>
            <dt>Subscription start</dt>
            <dd>{sampleBusiness.start}</dd>
          </div>
          <div>
            <dt>Next renewal</dt>
            <dd>{sampleBusiness.renewal}</dd>
          </div>
        </dl>
      </MerchantCard>
      {planOpen && (
        <ChangePlanDialog
          onClose={closePlan}
          onReview={(plan) => {
            closePlan();
            onAction(
              'Plan selection',
              `You selected the ${plan} sample plan. Billing is not connected, and your subscription has not changed.`,
            );
          }}
        />
      )}
    </>
  );
}
export function StoreLinkCard({
  onAction,
  readOnly,
}: {
  onAction: SampleAction;
  readOnly: boolean;
}) {
  const [message, setMessage] = useState(''),
    [qr, setQr] = useState(false);
  const close = useCallback(() => setQr(false), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        'https://' + sampleBusiness.storeLink,
      );
      setMessage('Sample store link copied.');
    } catch {
      setMessage(
        'Copy is unavailable. Select the sample link text to copy it.',
      );
    }
  }
  return (
    <MerchantCard className="md-store-link">
      <header>
        <h3>My store link</h3>
        <Badge tone="positive">
          <span className="md-status-dot" />
          Live
        </Badge>
      </header>
      <div className="md-link-input">
        <LinkIcon size={20} />
        <span>{sampleBusiness.storeLink}</span>
        <button
          type="button"
          disabled={readOnly}
          onClick={() => {
            void copy();
          }}
        >
          <Copy size={20} />
          {message.startsWith('Sample') ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="md-link-actions">
        <MerchantButton disabled={readOnly} onClick={() => setQr(true)}>
          <QrCode size={20} />
          QR code
        </MerchantButton>
        <MerchantButton
          disabled={readOnly}
          onClick={() =>
            onAction(
              'Preview page',
              'This is the store link from the Figma reference. A real public store page has not been connected.',
            )
          }
        >
          <Eye size={20} />
          Preview page
        </MerchantButton>
      </div>
      {message && (
        <p role="status" className="md-copy-status">
          {message}
        </p>
      )}
      <div className="md-link-statistics">
        <div>
          <span>Link visits</span>
          <strong>
            12,480 <Trend />
          </strong>
          <p>Up 8.2% vs yesterday</p>
        </div>
        <div>
          <span>Visits to orders</span>
          <strong>
            3.9% <Trend />
          </strong>
          <p>Up 0.4% vs yesterday</p>
        </div>
      </div>
      {qr && (
        <Modal title="Sample store QR code" onClose={close}>
          <img
            className="md-store-qr"
            src={storeQr}
            alt="QR code for the sample zellen.shop/apex-retail link"
          />
          <p>
            This QR encodes the Figma sample URL. No store has been published or
            connected.
          </p>
          <MerchantButton className="md-dialog-done" onClick={close}>
            Done
          </MerchantButton>
        </Modal>
      )}
    </MerchantCard>
  );
}
export function ChannelPerformance({
  onAction,
  readOnly,
}: {
  onAction: SampleAction;
  readOnly: boolean;
}) {
  return (
    <MerchantCard className="md-channel-performance">
      <header>
        <h3>Performance by share link</h3>
        <button
          type="button"
          className="md-text-button"
          disabled={readOnly}
          onClick={() => onAction('Share link performance')}
        >
          View all
          <ArrowRight size={22} />
        </button>
      </header>
      <div className="md-channel-scroll">
        <table>
          <thead>
            <tr>
              <th>Link</th>
              <th>Visits</th>
              <th>Orders</th>
              <th>Conv.</th>
            </tr>
          </thead>
          <tbody>
            {channelPerformance.map((channel) => (
              <tr key={channel.label}>
                <td>
                  <ChannelIcon name={channel.icon} />
                  {channel.label}
                </td>
                <td>
                  <div className="md-channel-visits">
                    <span>
                      <i
                        style={{ width: `${(channel.visits / 4820) * 100}%` }}
                      />
                    </span>
                    <strong>{channel.visits}</strong>
                  </div>
                </td>
                <td>{channel.orders}</td>
                <td>{channel.conversion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </MerchantCard>
  );
}

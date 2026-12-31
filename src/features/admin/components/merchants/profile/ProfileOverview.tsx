import { CountryRow } from './CountryRow';
import { usePlans } from '../../../hooks/use-plans';
import { planPrice } from '../../../lib/plans';
import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  File,
  History,
  MoreVertical,
  Pencil,
  PlusCircle,
  Shield,
} from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import storeMark from '@/assets/images/merchant/store-mark.png';
import { MerchantListButton } from '../MerchantListControls';
import {
  ChannelIcon,
  ProfileBadge,
  ProfileCard,
  VerificationChecks,
} from './ProfilePrimitives';
import type {
  MerchantProfileReference,
  ProfileDialog,
  ProfileDocument,
  VerificationTier,
} from '../../../types/merchant-profile';
import {
  profileChannels,
  profileSubscriptionReference,
} from '../../../data/merchant-profile';

export function ProfileSummary({
  profile,
  tier,
  onDialog,
  onUnavailable,
}: {
  profile: MerchantProfileReference;
  tier: VerificationTier;
  onDialog: (value: ProfileDialog) => void;
  onUnavailable: (title: string) => void;
}) {
  return (
    <div className="amp-summary-row">
      <ProfileCard className="amp-business">
        <div className="amp-identity">
          <img src={storeMark} alt="Apex Retail store logo" />
          <div>
            <h2>{profile.name}</h2>
            <ProfileBadge tone="blue">{profile.status}</ProfileBadge>
          </div>
          <MerchantListButton onClick={() => onUnavailable('Edit merchant')}>
            <Pencil size={20} aria-hidden />
            Edit
          </MerchantListButton>
        </div>
        <dl className="amp-business-details">
          {[
            ['Legal business name', profile.legalName],
            ['Trading name', profile.tradingName],
            ['Business type', profile.businessType],
            ['Industry', profile.industry],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <CountryRow />
          <div>
            <dt>Registered address</dt>
            <dd>{profile.address}</dd>
          </div>
          <div>
            <dt>Tax ID</dt>
            <dd>{profile.taxId}</dd>
          </div>
          <div>
            <dt>Primary contact</dt>
            <dd>
              {profile.contact}
              <small>
                {profile.email} · {profile.phone}
              </small>
            </dd>
          </div>
          <div>
            <dt>Account history</dt>
            <dd>
              Created {profile.created}
              <small>Last active: {profile.lastActive}</small>
            </dd>
          </div>
        </dl>
      </ProfileCard>
      <ProfileCard title="Verification Status" className="amp-verification">
        <div className="amp-tier">
          <span>Current tier</span>
          <ProfileBadge
            tone={
              tier === 'Fully Verified'
                ? 'green'
                : tier === 'Unverified'
                  ? 'red'
                  : 'amber'
            }
          >
            {tier}
          </ProfileBadge>
        </div>
        <VerificationChecks />
        <MerchantListButton
          className="amp-override"
          onClick={() => onDialog({ type: 'verification' })}
        >
          <Shield size={22} aria-hidden />
          Manual override
        </MerchantListButton>
      </ProfileCard>
    </div>
  );
}
function DocumentActions({
  document,
  onDialog,
  onUnavailable,
}: {
  document: ProfileDocument;
  onDialog: (value: ProfileDialog) => void;
  onUnavailable: (title: string) => void;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        className="aml-icon-button"
        type="button"
        ref={anchor}
        aria-label={`Actions for ${document.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreVertical size={22} />
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          onClose={close}
          title={`Actions for ${document.name}`}
          width={220}
          className="aml-popover aml-row-menu amp-document-menu"
          menu
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onDialog({ type: 'document', document });
            }}
          >
            <File size={20} aria-hidden />
            Open document
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onDialog({ type: 'review', document });
            }}
          >
            <History size={20} aria-hidden />
            Review history
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onUnavailable('Download document');
            }}
          >
            <Download size={20} aria-hidden />
            Download
          </button>
        </AnchoredPopover>
      )}
    </>
  );
}
export function ProfilePeople({
  profile,
  documents,
  onDialog,
  onUnavailable,
}: {
  profile: MerchantProfileReference;
  documents: ProfileDocument[];
  onDialog: (value: ProfileDialog) => void;
  onUnavailable: (title: string) => void;
}) {
  return (
    <div className="amp-people-row">
      <ProfileCard title="KYC Documents" className="amp-documents">
        <div
          className="amp-document-list"
          role="region"
          tabIndex={0}
          aria-label="KYC documents"
        >
          {documents.map((document) => (
            <div className="amp-document-row" key={document.id}>
              <div>
                <strong>{document.name}</strong>
                <small>
                  {document.uploadedAt
                    ? `Uploaded ${document.uploadedAt}`
                    : 'Upload date unavailable'}
                </small>
              </div>
              <ProfileBadge
                tone={
                  document.status === 'Approved'
                    ? 'green'
                    : document.status === 'Rejected'
                      ? 'red'
                      : 'amber'
                }
              >
                {document.status}
              </ProfileBadge>
              <DocumentActions
                document={document}
                onDialog={onDialog}
                onUnavailable={onUnavailable}
              />
            </div>
          ))}
        </div>
      </ProfileCard>
      <ProfileCard
        title="Owners & Authorised Users"
        className="amp-users"
        action={
          <button
            className="amp-text-button"
            type="button"
            onClick={() => onUnavailable('Add User')}
          >
            <PlusCircle size={20} aria-hidden />
            Add User
          </button>
        }
      >
        <div
          className="amp-table-scroll"
          role="region"
          tabIndex={0}
          aria-label="Owners and authorised users"
        >
          <table className="amp-table">
            <colgroup>
              {[32.17, 30.4, 12.91, 15.26, 9.26].map((width) => (
                <col key={width} style={{ width: `${width}%` }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {['Name', 'Email', 'Role', 'Last login', 'Action'].map(
                  (label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {profile.users.map((person) => (
                <tr key={person.email}>
                  <td>{person.name}</td>
                  <td>{person.email}</td>
                  <td>
                    {person.role === 'Owner' ? (
                      <ProfileBadge>{person.role}</ProfileBadge>
                    ) : (
                      person.role
                    )}
                  </td>
                  <td>{person.lastLogin}</td>
                  <td>
                    {person.role === 'Owner' ? (
                      '—'
                    ) : (
                      <button
                        className="amp-text-button"
                        type="button"
                        aria-label={`Remove ${person.name}`}
                        onClick={() => onUnavailable('Remove authorised user')}
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ProfileCard>
    </div>
  );
}
export function ProfileSubscription({
  plan,
  disconnected,
  onDialog,
  onUnavailable,
  standalone = false,
}: {
  plan: string;
  disconnected: Set<string>;
  onDialog: (value: ProfileDialog) => void;
  onUnavailable: (title: string) => void;
  standalone?: boolean;
}) {
  const { plans } = usePlans();
  const current = plans.find((p) => p.name === plan);
  return (
    <div className={`amp-plan-row ${standalone ? 'amp-plan-standalone' : ''}`}>
      <ProfileCard title="Subscription Plan" className="amp-subscription">
        <div className="amp-current-plan">
          <h3>{plan}</h3>
          <p>
            {plan === 'Enterprise'
              ? profileSubscriptionReference.price
              : current
                ? planPrice(current) +
                  ' / billed ' +
                  current.billing.toLowerCase()
                : 'Custom billing'}
          </p>
          <div>
            <MerchantListButton
              variant="primary"
              onClick={() => onDialog({ type: 'plan' })}
            >
              <ArrowLeftRight size={22} aria-hidden />
              Change Plan
            </MerchantListButton>
            <MerchantListButton
              onClick={() => onDialog({ type: 'plan-history' })}
            >
              <History size={20} aria-hidden />
              History
            </MerchantListButton>
          </div>
        </div>
        <dl className="amp-next-billing">
          <dt>Next billing</dt>
          <dd>{profileSubscriptionReference.nextBilling}</dd>
        </dl>
        <div className="amp-features">
          {profileSubscriptionReference.features.map((feature) => (
            <span key={feature}>{feature}</span>
          ))}
        </div>
      </ProfileCard>
      <ProfileCard title="Connected Channels" className="amp-channels">
        <div>
          {profileChannels.map((item) => {
            const channel = item.name;
            const connected = item.connected && !disconnected.has(channel);
            return (
              <div
                className="amp-channel-row"
                key={channel}
                data-connected={connected}
              >
                <ChannelIcon channel={channel} />
                <div>
                  <strong>{channel}</strong>
                  <small>
                    {connected
                      ? `Last activity: ${item.lastActivity ?? 'Not available'}`
                      : 'Not connected'}
                  </small>
                </div>
                <button
                  type="button"
                  className="amp-text-button"
                  aria-label={`${connected ? 'Disconnect' : 'Connect'} ${channel}`}
                  onClick={() =>
                    connected
                      ? onDialog({ type: 'disconnect', channel })
                      : onUnavailable(`Connect ${channel}`)
                  }
                >
                  {connected ? 'Disconnect' : 'Connect'}
                </button>
              </div>
            );
          })}
        </div>
      </ProfileCard>
    </div>
  );
}

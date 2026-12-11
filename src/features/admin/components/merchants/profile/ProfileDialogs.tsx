import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Download, Shield, TriangleAlert } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/features/auth';
import { MerchantListButton } from '../MerchantListControls';
import {
  ChannelIcon,
  ProfileBadge,
  VerificationChecks,
} from './ProfilePrimitives';
import { RiskGauge } from './ProfileFinance';
import { ProfileSelect } from './ProfileSelect';
import {
  planHistory,
  reviewHistory,
  profileChannels,
  profileSubscriptionReference,
} from '../../../data/merchant-profile';
import type {
  MerchantProfileReference,
  ProfileDialog,
  ProfileDocument,
} from '../../../types/merchant-profile';

const actionSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, 'Enter a reason to continue.')
    .max(2000, 'Use 2,000 characters or fewer.'),
});
type ActionValues = z.infer<typeof actionSchema>;
export type ProfileChange = {
  type: 'verification' | 'plan' | 'disconnect' | 'risk';
  value: string;
  note: string;
};

export function ProfileActionDialog({
  dialog,
  profile,
  plan,
  onClose,
  onApply,
}: {
  dialog: Exclude<
    ProfileDialog,
    null | { type: 'review' | 'document' | 'plan-history' }
  >;
  profile: MerchantProfileReference;
  plan: string;
  onClose: () => void;
  onApply: (change: ProfileChange) => void;
}) {
  const { user } = useAuth();
  const channelReference =
    dialog.type === 'disconnect'
      ? profileChannels.find((item) => item.name === dialog.channel)
      : undefined;
  const [value, setValue] = useState(
    dialog.type === 'verification'
      ? 'Fully Verified'
      : dialog.type === 'plan'
        ? 'Pro'
        : dialog.type === 'risk'
          ? 'Medium'
          : '',
  );
  const [notify, setNotify] = useState(true);
  const [selectError, setSelectError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ActionValues>({
    resolver: zodResolver(actionSchema),
    defaultValues: { note: '' },
  });
  const title =
    dialog.type === 'verification'
      ? 'Manual Override'
      : dialog.type === 'plan'
        ? 'Manual Plan Override'
        : dialog.type === 'disconnect'
          ? 'Disconnect Channel'
          : 'Flag Risk';
  const description =
    dialog.type === 'verification'
      ? 'Change this merchant’s verification tier. The change is logged with your note.'
      : dialog.type === 'plan'
        ? 'Move this merchant to another plan. Billing updates from the next cycle.'
        : dialog.type === 'risk'
          ? 'Raise this merchant’s risk level for the compliance team.'
          : undefined;
  return (
    <Modal
      title={title}
      {...(description ? { description } : {})}
      onClose={onClose}
      className={`amp-modal amp-action-modal amp-${dialog.type}-modal`}
    >
      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit((data) => {
            if (!value) {
              setSelectError('Select a disconnect reason.');
              return;
            }
            onApply({
              type: dialog.type,
              value: dialog.type === 'disconnect' ? dialog.channel : value,
              note: data.note,
            });
          })(event);
        }}
      >
        {dialog.type === 'verification' && (
          <>
            <div className="amp-inset">
              <VerificationChecks />
            </div>
            <ProfileSelect
              label="New verification status"
              value={value}
              onChange={setValue}
              options={['Unverified', 'Partially Verified', 'Fully Verified']}
            />
          </>
        )}
        {dialog.type === 'plan' && (
          <>
            <div className="amp-field">
              <span>Current plan</span>
              <div className="amp-inset amp-current-plan-summary">
                <div>
                  <strong>{plan}</strong>
                  <p>
                    {plan === 'Enterprise' ? '$499/month' : 'Sample selection'}
                  </p>
                </div>
                <ProfileBadge tone="green">● Active</ProfileBadge>
              </div>
            </div>
            <fieldset className="amp-plan-choices">
              <legend>Select new plan</legend>
              {profileSubscriptionReference.options.map((option) => (
                <label key={option.name} data-selected={value === option.name}>
                  <input
                    type="radio"
                    name="plan"
                    checked={value === option.name}
                    onChange={() => setValue(option.name)}
                  />
                  <span>
                    <strong>{option.name}</strong>
                    <small>{option.description}</small>
                  </span>
                  <span className="amp-plan-price">{option.price}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}
        {dialog.type === 'disconnect' && (
          <>
            <div className="amp-warning">
              <TriangleAlert size={22} aria-hidden />
              <p>
                Disconnecting stops all messaging through this channel
                immediately. The merchant will be notified.
              </p>
            </div>
            <div className="amp-field">
              <span>Channel</span>
              <div className="amp-inset amp-channel-summary">
                <ChannelIcon channel={dialog.channel} />
                <div>
                  <strong>{dialog.channel}</strong>
                  <small>
                    {channelReference?.since
                      ? `Connected since ${channelReference.since}`
                      : 'Connection date not supplied'}
                  </small>
                </div>
              </div>
              <dl className="amp-stat-grid">
                <div>
                  <dt>Messages sent</dt>
                  <dd>{channelReference?.messagesSent ?? 'Not supplied'}</dd>
                </div>
                <div>
                  <dt>Last activity</dt>
                  <dd>{channelReference?.lastActivity ?? 'Not supplied'}</dd>
                </div>
              </dl>
            </div>
            <ProfileSelect
              label="Disconnect reason"
              value={value}
              placeholder="Select a reason..."
              options={[
                'Policy violation',
                'Merchant request',
                'Billing issue',
                'Security concern',
                'Other',
              ]}
              onChange={(next) => {
                setValue(next);
                setSelectError('');
              }}
            />
            {selectError && (
              <p role="alert" className="amp-error">
                {selectError}
              </p>
            )}
          </>
        )}
        {dialog.type === 'risk' && (
          <>
            <div className="amp-field">
              <span>Current risk status</span>
              <div className="amp-inset amp-risk-current">
                <RiskGauge />
                <div>
                  <strong>{profile.name}</strong>
                  <p>Account #{profile.account}</p>
                </div>
              </div>
            </div>
            <fieldset className="amp-risk-choices">
              <legend>Set risk level</legend>
              <div>
                {['Low', 'Medium', 'High', 'Critical'].map((option) => (
                  <label key={option} data-selected={value === option}>
                    <input
                      type="radio"
                      name="risk"
                      checked={value === option}
                      onChange={() => setValue(option)}
                    />
                    {option}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
        <div className="amp-field">
          <label htmlFor="amp-action-note">
            {dialog.type === 'verification'
              ? 'Justification note'
              : dialog.type === 'plan'
                ? 'Override reason'
                : dialog.type === 'risk'
                  ? 'Flag note'
                  : 'Additional notes'}
            {dialog.type !== 'verification' && (
              <span className="amp-error"> *</span>
            )}
          </label>
          <textarea
            id="amp-action-note"
            {...register('note')}
            aria-invalid={!!errors.note}
            aria-describedby={errors.note ? 'amp-note-error' : undefined}
            placeholder={
              dialog.type === 'verification'
                ? 'Enter the reason for this override...'
                : dialog.type === 'plan'
                  ? 'Enter the reason for this plan change (required)...'
                  : dialog.type === 'risk'
                    ? 'Describe the risk concern in detail (required)...'
                    : 'Provide details for the disconnection (required)...'
            }
          />
          {errors.note && (
            <p id="amp-note-error" role="alert" className="amp-error">
              {errors.note.message}
            </p>
          )}
        </div>
        {dialog.type === 'disconnect' && (
          <label className="amp-notify">
            <input
              type="checkbox"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
            />
            Send the merchant a notification about this disconnection
          </label>
        )}
        {dialog.type === 'risk' && (
          <div className="amp-field">
            <label htmlFor="amp-flagged-by">Flagged by</label>
            <input
              id="amp-flagged-by"
              readOnly
              value={`${user?.email ?? 'Verified administrator'} · Super Admin`}
            />
          </div>
        )}
        <p className="amp-preview-note">
          Sample only. No live changes or notifications.
        </p>
        <footer>
          <MerchantListButton onClick={onClose}>Cancel</MerchantListButton>
          <MerchantListButton
            type="submit"
            variant="primary"
            className={
              dialog.type === 'risk' || dialog.type === 'disconnect'
                ? 'amp-danger'
                : ''
            }
          >
            {dialog.type === 'risk'
              ? 'Apply risk flag'
              : dialog.type === 'disconnect'
                ? 'Disconnect channel'
                : 'Apply override'}
          </MerchantListButton>
        </footer>
      </form>
    </Modal>
  );
}
export function ProfileHistoryDialog({
  kind,
  profile,
  document,
  plan,
  onClose,
}: {
  kind: 'review' | 'plan-history';
  profile: MerchantProfileReference;
  document?: ProfileDocument;
  plan: string;
  onClose: () => void;
}) {
  const review = kind === 'review';
  return (
    <Modal
      title={review ? 'Review History' : 'Plan Change History'}
      description={
        review
          ? `${document?.name ?? 'Certificate of Incorporation'} and related KYC documents`
          : `${profile.name} · current plan ${plan}`
      }
      onClose={onClose}
      className={`amp-modal amp-history-modal ${review ? 'amp-review-history' : ''}`}
    >
      <ol className="amp-history">
        {review
          ? reviewHistory.map((item) => (
              <li key={item.title} data-tone={item.tone}>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </li>
            ))
          : planHistory.map((item) => (
              <li key={item.date} data-tone="green">
                <time>{item.date}</time>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </li>
            ))}
      </ol>
      <MerchantListButton className="amp-full-button" onClick={onClose}>
        Close
      </MerchantListButton>
    </Modal>
  );
}
export function ProfileDocumentDialog({
  document,
  profile,
  onClose,
  onDecision,
  onDownload,
}: {
  document: ProfileDocument;
  profile: MerchantProfileReference;
  onClose: () => void;
  onDecision: (status: 'Approved' | 'Rejected') => void;
  onDownload: () => void;
}) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const incorporation = document.id === 'incorporation';
  return (
    <Modal
      title="Document Details"
      description={`${document.name} — ${profile.legalName}`}
      onClose={onClose}
      className="amp-modal amp-document-modal"
    >
      <div className="amp-document-detail">
        <div className="amp-document-preview">
          {incorporation ? (
            <article className="amp-certificate">
              <Shield size={32} aria-hidden />
              <h3>CERTIFICATE OF INCORPORATION</h3>
              <p className="amp-muted">Pursuant to the Companies Act 2006</p>
              <hr />
              <p>
                The Registrar of Companies for England and Wales hereby
                certifies that
              </p>
              <strong>{profile.legalName.toUpperCase()}</strong>
              <p>
                is this day incorporated under the Companies Act 2006 as a
                private company, that the company is limited by shares, and the
                situation of its registered office is in England and Wales.
              </p>
              <p className="amp-muted">
                Given at Companies House, Cardiff, on 10th January 2027.
              </p>
              <p className="amp-certificate-code">
                Registration No: 12345678
                <br />
                Verification code: A8B9C0D1
              </p>
              <p className="amp-preview-note">
                Figma sample · not an actual certificate
              </p>
            </article>
          ) : (
            <div className="amp-missing-document">
              <Shield size={32} />
              <h3>{document.name}</h3>
              <p>The original file is not supplied in this design reference.</p>
            </div>
          )}
        </div>
        <div className="amp-document-information">
          <h3>Document information</h3>
          <dl>
            <dt>Document type</dt>
            <dd>{document.name}</dd>
            <dt>Upload date</dt>
            <dd>{document.uploadedAt || 'Not supplied'}</dd>
            <dt>File</dt>
            <dd>{document.file}</dd>
            <dt>Current status</dt>
            <dd>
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
            </dd>
          </dl>
          <div className="amp-field">
            <label htmlFor="amp-document-note">Note for the merchant</label>
            <textarea
              id="amp-document-note"
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note, e.g. what needs to be resubmitted..."
              aria-invalid={!!error}
              aria-describedby={error ? 'amp-document-error' : undefined}
            />
            {error && (
              <p role="alert" id="amp-document-error" className="amp-error">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
      <p className="amp-preview-note">
        Sample review only. No KYC decision or merchant notification will be
        sent.
      </p>
      <footer>
        <MerchantListButton onClick={onDownload}>
          <Download size={22} aria-hidden />
          Download
        </MerchantListButton>
        <div>
          <MerchantListButton
            variant="primary"
            className="amp-danger"
            onClick={() => {
              if (!note.trim()) {
                setError('Add a note explaining the rejection.');
                return;
              }
              onDecision('Rejected');
            }}
          >
            Reject
          </MerchantListButton>
          <MerchantListButton
            variant="primary"
            onClick={() => onDecision('Approved')}
          >
            Approve
          </MerchantListButton>
        </div>
      </footer>
    </Modal>
  );
}

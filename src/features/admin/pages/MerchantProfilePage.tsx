import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Bell, Menu, X } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { AdminShell } from '../components/AdminShell';
import {
  ProfileSummary,
  ProfilePeople,
  ProfileSubscription,
} from '../components/merchants/profile/ProfileOverview';
import { ProfileFinance } from '../components/merchants/profile/ProfileFinance';
import { ProfileSupport } from '../components/merchants/profile/ProfileSupport';
import { ProfileChat } from '../components/merchants/profile/ProfileChat';
import {
  ProfileActionDialog,
  ProfileDocumentDialog,
  ProfileHistoryDialog,
  type ProfileChange,
} from '../components/merchants/profile/ProfileDialogs';
import { merchantProfileReference } from '../data/merchant-profile';
import { referenceMerchants } from '../data/merchant-list';
import type {
  ProfileDialog,
  VerificationTier,
} from '../types/merchant-profile';
import '../styles/merchant-list.css';
import '../styles/merchant-profile.css';

function MerchantProfileWorkspace({ merchantId }: { merchantId: string }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [dialog, setDialog] = useState<ProfileDialog>(null);
  const [tier, setTier] = useState<VerificationTier>(
    merchantProfileReference.tier,
  );
  const [plan, setPlan] = useState('Enterprise');
  const [documents, setDocuments] = useState(
    merchantProfileReference.documents,
  );
  const [disconnected, setDisconnected] = useState(new Set<string>());
  const [riskFlag, setRiskFlag] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const close = useCallback(() => setDialog(null), []);
  const merchant = referenceMerchants.find((item) => item.id === merchantId);
  const profile =
    merchantId === merchantProfileReference.id
      ? merchantProfileReference
      : null;
  const tab =
    params.get('tab') === 'chat'
      ? 'chat'
      : params.get('tab') === 'subscription'
        ? 'subscription'
        : 'general';
  const notes = params.get('conversation') === 'notes';
  const state: unknown = location.state;
  const listSearch =
    state &&
    typeof state === 'object' &&
    'merchantListSearch' in state &&
    typeof state.merchantListSearch === 'string' &&
    state.merchantListSearch.startsWith('?')
      ? state.merchantListSearch
      : '';
  useEffect(() => {
    const previous = document.title;
    document.title = `${merchant?.name ?? 'Merchant Profile'} | Xelen Commerce`;
    return () => {
      document.title = previous;
    };
  }, [merchant?.name]);
  function changeTab(next: string, conversation?: string) {
    const nextParams = new URLSearchParams(params);
    if (next === 'general') nextParams.delete('tab');
    else nextParams.set('tab', next);
    if (conversation === 'notes') nextParams.set('conversation', 'notes');
    else nextParams.delete('conversation');
    setParams(nextParams, { state: location.state as unknown });
  }
  function apply(change: ProfileChange) {
    if (
      change.type === 'verification' &&
      ['Unverified', 'Partially Verified', 'Fully Verified'].includes(
        change.value,
      )
    )
      setTier(change.value as VerificationTier);
    if (change.type === 'plan') setPlan(change.value);
    if (change.type === 'disconnect')
      setDisconnected((current) => new Set([...current, change.value]));
    if (change.type === 'risk') setRiskFlag(change.value);
    setNotice(
      'Sample change applied on this page only. No live account, billing, compliance record or notification was changed.',
    );
    close();
  }
  return (
    <AdminShell
      className={`admin-merchant-profile ${tab === 'chat' ? 'amp-chat-workspace' : ''}`}
    >
      {({ onMenu, mobileOpen, onUnavailable, onDetails }) => {
        const unavailable = (title: string) => {
          close();
          onUnavailable(title);
        };
        return (
          <>
            <header className="amp-header">
              <Link className="amp-back" to={`/admin/merchants${listSearch}`}>
                <ArrowLeft size={24} aria-hidden />
                Back to merchants
              </Link>
              <div className="amp-title-row">
                <button
                  type="button"
                  className="dashboard-icon-button dashboard-mobile-menu"
                  aria-label="Open admin navigation"
                  aria-controls="super-admin-navigation"
                  aria-expanded={mobileOpen}
                  onClick={onMenu}
                >
                  <Menu size={22} />
                </button>
                <h1>Merchant Details</h1>
                <span className="dashboard-sample-label">Sample data</span>
                <button
                  type="button"
                  className="amp-notifications"
                  aria-label="Notifications"
                  onClick={() =>
                    onDetails(
                      'Notifications',
                      'No live notifications are connected to this sample profile.',
                    )
                  }
                >
                  <Bell size={24} />
                </button>
              </div>
            </header>
            <nav className="amp-tabs" aria-label="Merchant profile sections">
              {[
                ['general', 'General'],
                ['chat', 'Chat'],
                ['subscription', 'Subscription'],
              ].map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  aria-current={tab === key ? 'page' : undefined}
                  onClick={() => changeTab(key!)}
                >
                  {label}
                </button>
              ))}
            </nav>
            {notice && (
              <div className="aml-notice amp-notice" role="status">
                <p>{notice}</p>
                <button
                  type="button"
                  className="aml-icon-button"
                  aria-label="Dismiss profile notification"
                  onClick={() => setNotice('')}
                >
                  <X size={20} />
                </button>
              </div>
            )}
            {!profile ? (
              <section className="dashboard-card amp-unavailable">
                <h2>{merchant ? merchant.name : 'Merchant not found'}</h2>
                <p>
                  {merchant
                    ? 'The approved detailed profile reference is for Apex Retail Solutions. Detailed sample data for this merchant has not been provided.'
                    : 'This sample merchant does not exist.'}
                </p>
                {merchant && (
                  <dl>
                    <dt>Business type</dt>
                    <dd>{merchant.businessType}</dd>
                    <dt>Status</dt>
                    <dd>{merchant.status}</dd>
                    <dt>Subscription</dt>
                    <dd>{merchant.plan}</dd>
                  </dl>
                )}
                <Link to={`/admin/merchants${listSearch}`}>
                  Back to merchant list
                </Link>
              </section>
            ) : (
              <>
                <div className="amp-content" hidden={tab !== 'general'}>
                  <ProfileSummary
                    profile={profile}
                    tier={tier}
                    onDialog={setDialog}
                    onUnavailable={unavailable}
                  />
                  <ProfilePeople
                    profile={profile}
                    documents={documents}
                    onDialog={setDialog}
                    onUnavailable={unavailable}
                  />
                  <ProfileSubscription
                    plan={plan}
                    disconnected={disconnected}
                    onDialog={setDialog}
                    onUnavailable={unavailable}
                  />
                  <ProfileFinance
                    flagged={riskFlag}
                    onFlag={() => setDialog({ type: 'risk' })}
                  />
                  <ProfileSupport
                    tickets={profile.tickets}
                    onOpen={(ticket) =>
                      onDetails(
                        ticket.id,
                        `${ticket.subject} · ${ticket.status}. This is a fixed sample ticket. Full support-ticket management is not connected.`,
                      )
                    }
                  />
                </div>
                <div hidden={tab !== 'chat'}>
                  <ProfileChat
                    notes={notes}
                    merchantName={profile.name}
                    onTab={(value) =>
                      changeTab('chat', value ? 'notes' : 'messages')
                    }
                    onUnavailable={unavailable}
                  />
                </div>
                {tab === 'subscription' && (
                  <ProfileSubscription
                    plan={plan}
                    disconnected={disconnected}
                    onDialog={setDialog}
                    onUnavailable={unavailable}
                    standalone
                  />
                )}
                {dialog?.type === 'review' ||
                dialog?.type === 'plan-history' ? (
                  <ProfileHistoryDialog
                    kind={dialog.type}
                    profile={profile}
                    plan={plan}
                    {...(dialog.type === 'review'
                      ? { document: dialog.document }
                      : {})}
                    onClose={close}
                  />
                ) : dialog?.type === 'document' ? (
                  <ProfileDocumentDialog
                    document={dialog.document}
                    profile={profile}
                    onClose={close}
                    onDownload={() => unavailable('Download document')}
                    onDecision={(status) => {
                      setDocuments((current) =>
                        current.map((item) =>
                          item.id === dialog.document.id
                            ? { ...item, status }
                            : item,
                        ),
                      );
                      setNotice(
                        `Sample document marked ${status.toLowerCase()} locally. No KYC decision or notification was sent.`,
                      );
                      close();
                    }}
                  />
                ) : (
                  dialog && (
                    <ProfileActionDialog
                      key={dialog.type}
                      dialog={dialog}
                      profile={profile}
                      plan={plan}
                      onClose={close}
                      onApply={apply}
                    />
                  )
                )}
              </>
            )}
          </>
        );
      }}
    </AdminShell>
  );
}
export function MerchantProfilePage() {
  const { merchantId = '' } = useParams();
  const { user, snapshot } = useAuth();
  return (
    <MerchantProfileWorkspace
      key={`${user!.id}:${snapshot.generation}:${merchantId}`}
      merchantId={merchantId}
    />
  );
}

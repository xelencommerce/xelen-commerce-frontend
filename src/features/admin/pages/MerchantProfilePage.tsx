import { ChangePlan } from '../components/subscriptions/ChangePlan';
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
import { fixedMerchantActivity } from '../data/master-dashboard';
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
  const [assignedPlan, setPlan] = useState<string | null>(null);
  // General and Subscription show distinct sample snapshots in the supplied designs.
  const plan =
    assignedPlan ??
    (params.get('tab') === 'subscription' ? 'Pro' : 'Enterprise');
  const [documents, setDocuments] = useState(
    merchantProfileReference.documents,
  );
  const [disconnected, setDisconnected] = useState(new Set<string>());
  const [riskFlag, setRiskFlag] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const close = useCallback(() => setDialog(null), []);
  const regional = params.get('preview') === 'regional';
  const merchant =
    regional && merchantId !== merchantProfileReference.id
      ? undefined
      : referenceMerchants.find((item) => item.id === merchantId);
  const activity =
    !merchant && !regional
      ? fixedMerchantActivity.find((item) => item.id === merchantId)
      : undefined;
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
  const listTo = regional
    ? '/admin/admin-management?tab=restricted'
    : '/admin/merchants' + listSearch;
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
              <Link className="amp-back" to={listTo}>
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

                <button
                  type="button"
                  className="amp-notifications"
                  aria-label="Notifications"
                  onClick={() => onUnavailable('Notifications')}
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
                <h2>
                  {merchant?.name ??
                    activity?.name ??
                    (regional
                      ? 'Merchant not available'
                      : 'Merchant not found')}
                </h2>
                <p>
                  {activity
                    ? 'Recent merchant activity'
                    : regional
                      ? 'This merchant doesn’t exist or you don’t have access to it.'
                      : merchant
                        ? 'Merchant information'
                        : 'This merchant could not be found.'}
                </p>
                {activity && (
                  <dl>
                    <dt>Status change</dt>
                    <dd>{activity.status}</dd>
                    <dt>Plan</dt>
                    <dd>{activity.plan}</dd>
                    <dt>Date</dt>
                    <dd>{activity.date}</dd>
                  </dl>
                )}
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
                <Link to={listTo}>Back to merchant list</Link>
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
                        `${ticket.subject} · ${ticket.status} · Assigned to ${ticket.agent} · Opened ${ticket.opened}`,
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
                  <>
                    <ChangePlan
                      current={plan}
                      onChange={(value) => {
                        setPlan(value);
                        setNotice(
                          'Subscription changed to ' +
                            value +
                            ' in this preview.',
                        );
                      }}
                    />
                    <details className="amp-extra">
                      <summary>Plan history and connected channels</summary>
                      <ProfileSubscription
                        plan={plan}
                        disconnected={disconnected}
                        onDialog={setDialog}
                        onUnavailable={unavailable}
                        standalone
                      />
                    </details>
                  </>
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

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Store, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Loader } from '@/components/feedback/Loader';
import { profileApi } from '../services/profile-api';
import { BusinessProfileForm } from '../components/BusinessProfileForm';
import '../styles/merchant.css';
import { Link } from 'react-router';
import {
  MerchantShell,
  MerchantMenuButton,
} from '../components/dashboard/MerchantShell';

export function MerchantAccountPage() {
  const { user, session, snapshot } = useAuth();
  const memberships = user!.memberships;
  const selected =
    memberships.find((member) => member.tenantId === snapshot.activeTenant) ??
    (memberships.length === 1 ? memberships[0] : undefined);
  const canRead =
    selected?.permissions.includes('merchant.profile.read') ?? false;
  const profile = useQuery({
    queryKey: [
      'tenant',
      selected?.tenantId,
      'business-profile',
      user!.id,
      snapshot.generation,
    ],
    queryFn: ({ signal }) => profileApi.get(selected!.tenantId, signal),
    enabled: Boolean(selected) && canRead && selected?.status !== 'SUSPENDED',
    meta: { protected: true },
  });
  useEffect(() => {
    const previous = document.title;
    document.title = 'Merchant workspace | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <MerchantShell>
      {({ onMenu }) => (
        <div className="merchant-home">
          <div className="md-account-navigation">
            <MerchantMenuButton onClick={onMenu} />
            <Link to="/merchant">← Back to dashboard</Link>
          </div>
          <header className="merchant-heading">
            <span className="merchant-icon">
              <Store size={24} />
            </span>
            <div>
              <h1>Merchant</h1>
              <p>Your account and business workspace.</p>
            </div>
          </header>
          <div className="merchant-home-grid">
            <Card className="merchant-account">
              <header>
                <UserRound size={20} />
                <h2>Your account</h2>
              </header>
              <dl>
                <dt>Email</dt>
                <dd>{user!.email}</dd>
                <dt>Email status</dt>
                <dd>
                  <ShieldCheck size={16} /> Verified
                </dd>
                <dt>Verification method</dt>
                <dd>
                  {user!.mfaMethod === 'TOTP'
                    ? 'Authenticator app'
                    : user!.mfaMethod === 'SMS'
                      ? 'SMS'
                      : 'Recovery code'}
                </dd>
                <dt>Role</dt>
                <dd>
                  {selected?.role === 'MERCHANT_ADMIN'
                    ? 'Merchant Admin'
                    : (selected?.role ?? 'Select a business')}
                </dd>
              </dl>
            </Card>
            <Card className="merchant-business">
              <header>
                <Store size={20} />
                <h2>Business profile</h2>
              </header>
              {memberships.length > 1 && (
                <label className="merchant-business-selector">
                  Business
                  <select
                    aria-label="Select business"
                    value={selected?.tenantId ?? ''}
                    onChange={(event) => {
                      if (event.target.value)
                        session.selectTenant(event.target.value, user!);
                    }}
                  >
                    <option value="">Choose a business</option>
                    {memberships.map((item) => (
                      <option key={item.tenantId} value={item.tenantId}>
                        {item.name ?? `Business ${item.tenantId.slice(0, 8)}`} ·{' '}
                        {item.status ?? 'Pending'}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!selected ? (
                <p>Select an authorized business to continue.</p>
              ) : selected.status === 'SUSPENDED' ? (
                <ErrorState
                  title="Business access restricted"
                  description="This business is suspended. Select another authorized business if available."
                />
              ) : !canRead ? (
                <ErrorState
                  title="Profile access required"
                  description="Your membership does not grant access to this business profile."
                />
              ) : profile.isPending ? (
                <Loader label="Loading business profile…" />
              ) : profile.isError ? (
                <ErrorState
                  title="Business profile could not load"
                  onRetry={() => {
                    void profile.refetch();
                  }}
                />
              ) : (
                <>
                  <div className="merchant-business-summary">
                    <div>
                      <strong>
                        {profile.data.name ?? 'Set up your business'}
                      </strong>
                      <span>
                        {profile.data.profile?.industry ??
                          'Complete your business details below.'}
                      </span>
                    </div>
                    <span
                      className="merchant-status"
                      data-status={profile.data.status}
                    >
                      {profile.data.status.charAt(0) +
                        profile.data.status.slice(1).toLowerCase()}
                    </span>
                  </div>
                  {profile.isFetching && (
                    <p role="status">Updating business information…</p>
                  )}
                  {selected.permissions.includes('merchant.profile.update') ? (
                    <BusinessProfileForm
                      key={selected.tenantId}
                      tenantId={selected.tenantId}
                      initial={profile.data.profile}
                    />
                  ) : (
                    <p>Your membership has read-only access.</p>
                  )}
                </>
              )}
            </Card>
          </div>
        </div>
      )}
    </MerchantShell>
  );
}

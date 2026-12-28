import { Link, Navigate, useLocation } from 'react-router';
import { useEffect, type PropsWithChildren } from 'react';
import { routes } from '@/constants/routes';
import {
  BlockingActivity,
  WorkspaceSkeleton,
} from '@/components/feedback/BlockingActivity';
import { authErrorMessage } from '@/lib/api/api-error';
import { useAuth } from '../hooks/use-auth';
import { useAuthAction } from '../hooks/use-auth-action';
import { destination } from '../lib/auth-destination';
import { AuthSection } from './AuthSection';
import { AuthButton } from './AuthButton';
import { AuthFeedback } from './AuthFeedback';
export function SessionPending() {
  const { session, snapshot, me } = useAuth();
  if (snapshot.status === 'error' || me.isError)
    return (
      <div className="auth-form">
        <AuthFeedback tone="error">
          {authErrorMessage(snapshot.error ?? me.error)}
        </AuthFeedback>
        <AuthButton
          onClick={() => {
            if (snapshot.status === 'error') void session.restore();
            else void me.refetch();
          }}
        >
          Try again
        </AuthButton>
      </div>
    );
  return (
    <BlockingActivity label="Restoring your secure session…">
      <WorkspaceSkeleton />
    </BlockingActivity>
  );
}
export function GuestOnly({
  children,
  eager = false,
}: PropsWithChildren<{ eager?: boolean }>) {
  const { snapshot, user } = useAuth();
  if (
    (!eager && snapshot.status === 'restoring') ||
    (snapshot.status === 'ready' && !user)
  )
    return <SessionPending />;
  if (user)
    return (
      <Navigate
        to={
          snapshot.hasRecoveryCodes ? routes.recoveryCodes : destination(user)
        }
        replace
      />
    );
  return children;
}
export function RequireRole({
  area,
  children,
}: PropsWithChildren<{ area: 'admin' | 'merchant' }>) {
  const { snapshot, user } = useAuth();
  if (
    snapshot.status === 'restoring' ||
    snapshot.status === 'error' ||
    (snapshot.status === 'ready' && !user)
  )
    return (
      <main id="main-content" aria-label="Session restoration" className="p-6">
        <SessionPending />
      </main>
    );
  if (!user) return <Navigate to={routes.login} replace />;
  if (snapshot.hasRecoveryCodes)
    return <Navigate to={routes.recoveryCodes} replace />;
  if (
    area === 'admin'
      ? !user.roles.includes('SUPER_ADMIN') || user.mfaMethod !== 'TOTP'
      : !user.memberships.length
  )
    return <Navigate to={routes.authAccessDenied} replace />;
  return children;
}
export function AuthCompletionPage() {
  const { snapshot, user } = useAuth();
  if (snapshot.status === 'anonymous')
    return <Navigate to={routes.login} replace />;
  if (!user) return <SessionPending />;
  return (
    <Navigate
      to={snapshot.hasRecoveryCodes ? routes.recoveryCodes : destination(user)}
      replace
    />
  );
}
export function SessionControls() {
  const { session } = useAuth();
  const logout = useAuthAction<boolean>((all) => session.logout(all));
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button
        type="button"
        disabled={logout.pending}
        onClick={() => {
          void logout.run(false);
        }}
      >
        Log out
      </button>
      <button
        type="button"
        disabled={logout.pending}
        onClick={() => {
          void logout.run(true);
        }}
      >
        Log out all devices
      </button>
      {logout.error && (
        <span role="alert">
          {authErrorMessage(logout.error)} Revocation is pending; retry sign
          out.
        </span>
      )}
    </div>
  );
}
export function AccessDeniedPage() {
  const { user } = useAuth();
  return (
    <AuthSection
      title="Workspace access required"
      subtitle={
        user?.roles.includes('SUPER_ADMIN')
          ? 'Super Admin access requires signing in with your authenticator app.'
          : 'This account has no permission to enter that workspace.'
      }
    >
      <SessionControls />
      <Link to={routes.login} className="auth-link">
        Return to login
      </Link>
    </AuthSection>
  );
}
export function MissingChallenge() {
  return (
    <AuthSection
      title="Restart verification"
      subtitle="Your verification session is missing or has expired. Sign in again or request another verification email."
    >
      <Link to={routes.login} className="auth-link">
        Return to login
      </Link>
      <Link to={routes.registrationEmail} className="auth-link">
        Request verification email
      </Link>
    </AuthSection>
  );
}

export function PendingLogoutNotice() {
  const { session, snapshot } = useAuth();
  const isLogin = useLocation().pathname === routes.login;
  const retry = useAuthAction<void>(() => session.retryLogout());
  useEffect(() => {
    if (!isLogin || !snapshot.logoutPending) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = 1000;
    const finish = async () => {
      try {
        await session.retryLogout();
      } catch {
        if (!cancelled) {
          timer = setTimeout(() => void finish(), delay);
          delay = Math.min(delay * 2, 30000);
        }
      }
    };
    timer = setTimeout(() => void finish(), 0);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isLogin, session, snapshot.logoutPending]);
  if (!snapshot.logoutPending || isLogin) return null;
  return (
    <div className="auth-session-notice">
      <AuthFeedback tone="error">
        Sign-out confirmation is pending. Your local session is cleared.{' '}
        <button
          type="button"
          className="auth-link"
          disabled={retry.pending}
          onClick={() => {
            void retry.run();
          }}
        >
          Retry sign out
        </button>
        {retry.error && <span> {authErrorMessage(retry.error)}</span>}
      </AuthFeedback>
    </div>
  );
}

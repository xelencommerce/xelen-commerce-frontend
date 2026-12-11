import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router';
import { routes } from '@/constants/routes';
import { authErrorMessage } from '@/lib/api/api-error';
import { useAuth } from '../hooks/use-auth';
import { useAuthAction } from '../hooks/use-auth-action';
import { useLinkToken } from '../hooks/use-link-token';
import { usePageTitle } from '../hooks/use-page-title';
import { authApi } from '../services/auth-api';
import { AuthSection } from '../components/AuthSection';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthField } from '../components/AuthField';
import { AuthButton } from '../components/AuthButton';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { SessionPending } from '../components/AuthenticationState';
import { loginSchema, resetPasswordSchema } from '../schemas/auth-schemas';
import type { AdminSetupContext, AdminSetupValues } from '../types/api';

export function AdminSetupPage() {
  const { token, version } = useLinkToken();
  return <AdminSetupScreen key={version} token={token} />;
}
function AdminSetupScreen({ token }: { token: string }) {
  usePageTitle('Secure administrator setup');
  const { session, snapshot } = useAuth();
  // The key identifies this mounted screen, never the capability token or identity.
  const contextId = useId();
  const context = useQuery({
    queryKey: ['auth', 'admin-setup-context', contextId],
    queryFn: ({ signal }) => authApi.adminSetupContext(token, signal),
    enabled:
      Boolean(token) &&
      snapshot.status === 'anonymous' &&
      !snapshot.logoutPending,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const logout = useAuthAction<void>(
    () => session.retryLogout(),
    'Signing out…',
  );
  if (snapshot.status === 'restoring' || snapshot.status === 'error')
    return <SessionPending />;
  return (
    <AuthSection
      title="Secure administrator setup"
      subtitle="Verify your email ownership and configure your own authenticator."
      backTo={routes.login}
    >
      {snapshot.status === 'ready' ? (
        <>
          <AuthFeedback>
            Sign out of the current account before continuing this invitation.
          </AuthFeedback>
          {logout.error && (
            <AuthFeedback tone="error">
              {authErrorMessage(logout.error)}
            </AuthFeedback>
          )}
          <AuthButton
            loading={logout.pending}
            onClick={() => {
              void logout.run();
            }}
          >
            Sign out and continue setup
          </AuthButton>
        </>
      ) : snapshot.logoutPending ? (
        <div className="auth-form">
          <p>Finish signing out of the previous session to continue setup.</p>
          <AuthButton
            loading={logout.pending}
            onClick={() => {
              void logout.run();
            }}
          >
            Complete sign-out and continue setup
          </AuthButton>
          {logout.error && (
            <p className="auth-field-error" role="alert">
              {authErrorMessage(logout.error)}
            </p>
          )}
        </div>
      ) : !token ? (
        <p>
          Reopen your administrator setup email. If the link has expired, ask
          the authorized operator for a new invitation.{' '}
          <Link className="auth-link" to={routes.login}>
            Return to login
          </Link>
        </p>
      ) : context.isPending ? (
        <AuthFeedback>Checking your setup invitation…</AuthFeedback>
      ) : context.error ? (
        <AuthFeedback tone="error">
          {authErrorMessage(context.error)}
        </AuthFeedback>
      ) : (
        context.data && <AdminSetupForm token={token} context={context.data} />
      )}
    </AuthSection>
  );
}
function AdminSetupForm({
  token,
  context,
}: {
  token: string;
  context: AdminSetupContext;
}) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const creating = context.passwordAction === 'CREATE';
  const requirementsId = useId();
  const schema = creating
    ? resetPasswordSchema
    : z.object({ password: loginSchema.shape.password });
  const form = useForm<AdminSetupValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const accept = useAuthAction<AdminSetupValues>(async (values) => {
    await session.acceptAdminSetup(
      token,
      creating ? values : { password: values.password },
    );
    // Explicit acceptance starts enrollment. If QR generation fails, its existing screen offers retry.
    try {
      await session.setupEnrollment();
    } finally {
      await navigate(routes.signupAuthenticator, { replace: true });
    }
  }, 'Preparing your authenticator…');
  return (
    <form
      className="auth-form"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit(async (values) => {
          try {
            await accept.run(values);
          } finally {
            form.reset();
          }
        })(event);
      }}
    >
      <p>
        Continue setup for {context.maskedEmail}.{' '}
        {creating
          ? 'Create your own password.'
          : 'Confirm your current password; it will stay unchanged.'}
      </p>
      {accept.error && (
        <AuthFeedback tone="error">
          {authErrorMessage(accept.error)}
        </AuthFeedback>
      )}
      <div className="auth-fields">
        <div>
          <AuthField
            label={creating ? 'Password' : 'Current password'}
            kind="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            disabled={accept.pending}
            {...form.register('password')}
            error={form.formState.errors.password?.message}
            {...(creating ? { 'aria-describedby': requirementsId } : {})}
          />
          {creating && (
            <PasswordRequirements password={password} id={requirementsId} />
          )}
        </div>
        {creating && (
          <AuthField
            label="Confirm password"
            kind="password"
            autoComplete="new-password"
            disabled={accept.pending}
            {...form.register('confirmPassword')}
            error={form.formState.errors.confirmPassword?.message}
          />
        )}
      </div>
      <AuthButton type="submit" loading={accept.pending}>
        Continue
      </AuthButton>
    </form>
  );
}

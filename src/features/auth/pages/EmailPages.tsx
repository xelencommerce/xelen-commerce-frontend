import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import emailIllustration from '@/assets/images/auth/email-sent.svg';
import { routes } from '@/constants/routes';
import { authErrorMessage } from '@/lib/api/api-error';
import { AuthSection } from '../components/AuthSection';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthField } from '../components/AuthField';
import { AuthButton } from '../components/AuthButton';
import { ResendControl } from '../components/ResendControl';
import { GuestOnly, SessionControls } from '../components/AuthenticationState';
import { useAuth } from '../hooks/use-auth';
import { useAuthAction } from '../hooks/use-auth-action';
import { authApi } from '../services/auth-api';
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from '../schemas/auth-schemas';
import { useLinkToken } from '../hooks/use-link-token';
import { useDeadline } from '../hooks/use-deadline';
import { usePageTitle } from '../hooks/use-page-title';
import { useRegistrationContinuation } from '../hooks/use-registration-continuation';
export function ForgotPasswordPage() {
  usePageTitle('Reset your password');
  const { session } = useAuth();
  const navigate = useNavigate();
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const request = useAuthAction<ForgotPasswordValues>(async ({ email }) => {
    const result = await authApi.forgotPassword(email);
    session.setEmail(email, result.resendAfter ?? 0);
  });
  return (
    <GuestOnly>
      <AuthSection
        title="Reset your password"
        subtitle="Enter your email address and we will send you a reset link."
        backTo={routes.login}
        feedback={
          request.error && (
            <AuthFeedback tone="error">
              {authErrorMessage(request.error)}
            </AuthFeedback>
          )
        }
      >
        <form
          className="auth-form"
          noValidate
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              if (await request.run(values)) await navigate(routes.checkEmail);
            })(event);
          }}
        >
          <AuthField
            label="Email"
            autoComplete="email"
            placeholder="name@company.com"
            disabled={request.pending}
            {...form.register('email')}
            error={
              form.formState.errors.email?.message ??
              request.error?.fields?.email?.[0]
            }
          />
          <AuthButton type="submit" loading={request.pending}>
            Send reset link
          </AuthButton>
        </form>
      </AuthSection>
    </GuestOnly>
  );
}
export function EmailConfirmationPage({
  registration = false,
}: {
  registration?: boolean;
}) {
  usePageTitle('Check your email');
  const { session, snapshot } = useAuth();
  const continuation = useRegistrationContinuation(registration);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: snapshot.email },
  });
  const resendDeadline = useDeadline(snapshot.resendAt);
  const [accepted, setAccepted] = useState(Boolean(snapshot.email));
  const resend = useAuthAction<ForgotPasswordValues>(async ({ email }) => {
    if (registration) await session.resendEmail(email);
    else {
      const result = await authApi.forgotPassword(email);
      session.setEmail(email, result.resendAfter ?? 0);
    }
    setAccepted(true);
  });
  const resendAction = async () => {
    const values = snapshot.email
      ? { email: snapshot.email }
      : form.getValues();
    if (!snapshot.email && !(await form.trigger())) return 0;
    const success = await resend.run(values);
    return success
      ? Math.max(
          0,
          Math.ceil((session.getSnapshot().resendAt - Date.now()) / 1000),
        )
      : (resend.getError()?.retryAfter ?? 0);
  };
  return (
    <GuestOnly>
      <AuthSection
        title="Check your email"
        subtitle={
          continuation.terminal ??
          (accepted || snapshot.email
            ? `If eligible, ${snapshot.email || 'your email address'} will receive ${registration ? 'a verification' : 'a password reset'} link. Open it to continue.`
            : `Request ${registration ? 'an email verification' : 'a password reset'} link to continue.`)
        }
        backTo={registration ? routes.register : routes.forgotPassword}
        feedback={
          resend.error || continuation.error ? (
            <AuthFeedback tone="error">
              {authErrorMessage(resend.error ?? continuation.error)}
            </AuthFeedback>
          ) : accepted ? (
            <AuthFeedback>
              Your request was accepted. Email delivery is not yet confirmed.
            </AuthFeedback>
          ) : undefined
        }
      >
        <img
          className="auth-email-illustration"
          src={emailIllustration}
          width={536}
          height={240}
          alt="An envelope with a confirmation letter"
        />
        {continuation.monitoring && (
          <p className="auth-helper-text">
            Verify the email on any device. This tab will continue
            automatically.
          </p>
        )}
        {continuation.terminal && (
          <Link to={routes.login} className="auth-link auth-centered-link">
            Continue to login
          </Link>
        )}
        <form
          className="auth-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void resendAction();
          }}
        >
          {!snapshot.email && (
            <AuthField
              label="Email"
              autoComplete="email"
              {...form.register('email')}
              error={form.formState.errors.email?.message}
            />
          )}
          <div className="auth-email-help">
            <p>Didn’t get the email? Check your spam folder.</p>
            <ResendControl
              key={snapshot.resendAt}
              label="Resend link"
              initialSeconds={resendDeadline.seconds}
              disabled={
                resend.pending ||
                continuation.pending ||
                Boolean(continuation.terminal)
              }
              onResend={resendAction}
            />
          </div>
        </form>
      </AuthSection>
    </GuestOnly>
  );
}
export function VerifyEmailPage() {
  const { token, version } = useLinkToken();
  return <VerifyEmailScreen key={version} token={token} />;
}
function VerifyEmailScreen({ token }: { token: string }) {
  usePageTitle('Verify your email');
  const { session, snapshot, user } = useAuth();
  const navigate = useNavigate();
  const [verified, setVerified] = useState(false);
  const verify = useAuthAction<void>(async () => {
    const result = await session.verifyEmail(token);
    if (result === 'EMAIL_VERIFIED') setVerified(true);
    else if (result)
      await navigate(routes.signupVerification, { replace: true });
  });
  return (
    <AuthSection
      title={verified ? 'Email verified' : 'Verify your email'}
      subtitle={
        verified
          ? 'Email verified. Return to your original browser. It will continue automatically.'
          : token
            ? 'Confirm your email address to continue to secure two-factor setup.'
            : 'Open your verification email or request another link.'
      }
      feedback={
        verify.error && (
          <AuthFeedback tone="error">
            {authErrorMessage(verify.error)}
          </AuthFeedback>
        )
      }
    >
      {user ? (
        <>
          <p>Sign out before continuing with this verification link.</p>
          <SessionControls />
        </>
      ) : verified ? (
        snapshot.registrationId ? (
          <Link
            to={routes.registrationEmail}
            className="auth-link auth-centered-link"
          >
            Continue signup in this tab
          </Link>
        ) : (
          <Link to={routes.login} className="auth-link auth-centered-link">
            Continue to login
          </Link>
        )
      ) : token ? (
        <AuthButton
          loading={verify.pending}
          disabled={snapshot.status === 'restoring'}
          onClick={() => {
            void verify.run();
          }}
        >
          Verify email
        </AuthButton>
      ) : null}
      {!verified && (
        <Link
          to={routes.registrationEmail}
          className="auth-link auth-centered-link"
        >
          Request verification email
        </Link>
      )}
    </AuthSection>
  );
}
export function RegistrationEmailPage() {
  return <EmailConfirmationPage registration />;
}
export function CheckEmailPage() {
  return <EmailConfirmationPage />;
}

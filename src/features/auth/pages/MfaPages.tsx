import { Link, Navigate, useNavigate } from 'react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ChevronRight, ShieldCheck, Smartphone, KeyRound } from 'lucide-react';
import { routes } from '@/constants/routes';
import { authErrorMessage } from '@/lib/api/api-error';
import { AuthSection } from '../components/AuthSection';
import { AuthButton } from '../components/AuthButton';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthField } from '../components/AuthField';
import { VerificationForm } from '../components/VerificationForm';
import { ResendControl } from '../components/ResendControl';
import {
  MissingChallenge,
  SessionPending,
} from '../components/AuthenticationState';
import { destination } from '../lib/auth-destination';
import { useDeadline } from '../hooks/use-deadline';
import { useAuth } from '../hooks/use-auth';
import { useAuthAction } from '../hooks/use-auth-action';
import { usePageTitle } from '../hooks/use-page-title';
import type { Factor } from '../types/api';
export function VerificationMethodPage() {
  usePageTitle('Two-factor authentication');
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const choice = useAuthAction<Factor>(async (method) => {
    if (
      method === 'TOTP' &&
      snapshot.flow?.status === 'MFA_ENROLLMENT_REQUIRED'
    )
      await session.setupEnrollment();
    else if (
      method !== 'SMS' ||
      snapshot.flow?.status !== 'MFA_ENROLLMENT_REQUIRED'
    )
      await session.selectMethod(method);
  });
  const flow = snapshot.flow;
  const deadline = useDeadline(flow?.expiresAt ?? 0);
  if (!flow || deadline.expired) return <MissingChallenge />;
  const enrolling = flow.status === 'MFA_ENROLLMENT_REQUIRED';
  async function select(method: Factor) {
    if (!(await choice.run(method))) return;
    await navigate(
      method === 'SMS'
        ? enrolling
          ? routes.signupPhone
          : routes.smsVerification
        : method === 'RECOVERY'
          ? routes.recoveryVerification
          : enrolling
            ? routes.signupAuthenticator
            : routes.authenticatorVerification,
    );
  }
  return (
    <AuthSection
      title="Two-factor authentication"
      subtitle={
        enrolling
          ? 'Add your verification method'
          : 'Choose your verification method'
      }
      backTo={routes.login}
      feedback={
        choice.error && (
          <AuthFeedback tone="error">
            {authErrorMessage(choice.error)}
          </AuthFeedback>
        )
      }
    >
      <div className="auth-methods">
        {(flow.availableMethods.includes('SMS') ||
          flow.unavailableMethods.some((item) => item.method === 'SMS')) && (
          <button
            type="button"
            className="auth-method"
            disabled={choice.pending || !flow.availableMethods.includes('SMS')}
            onClick={() => {
              void select('SMS');
            }}
          >
            <span className="auth-icon-tile">
              <Smartphone size={24} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="auth-method-copy">
              <strong>
                {enrolling ? 'Connect your phone' : 'Send a code to your phone'}
              </strong>
              <span>
                {flow.availableMethods.includes('SMS')
                  ? 'Receive SMS code with OTP'
                  : 'SMS is currently unavailable'}
              </span>
            </span>
            <ChevronRight size={24} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        {flow.availableMethods.includes('TOTP') && (
          <button
            type="button"
            className="auth-method"
            disabled={choice.pending}
            onClick={() => {
              void select('TOTP');
            }}
          >
            <span className="auth-icon-tile">
              <ShieldCheck size={24} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="auth-method-copy">
              <strong>
                {enrolling
                  ? 'Set up authenticator app'
                  : 'Use your authenticator app'}
              </strong>
              <span>Generate a code with Google/Authy</span>
            </span>
            <ChevronRight size={24} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        {flow.availableMethods.includes('RECOVERY') && (
          <button
            type="button"
            className="auth-method"
            disabled={choice.pending}
            onClick={() => {
              void select('RECOVERY');
            }}
          >
            <span className="auth-icon-tile">
              <KeyRound size={24} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="auth-method-copy">
              <strong>Use a recovery code</strong>
              <span>Each saved code can be used once</span>
            </span>
          </button>
        )}
      </div>
      {!flow.availableMethods.length && (
        <AuthFeedback tone="error">
          No verification method is currently available. Sign in again when your
          enrolled method becomes available.
        </AuthFeedback>
      )}
    </AuthSection>
  );
}
export function AuthenticatorSetupPage() {
  usePageTitle('Set up authenticator app');
  const { session, snapshot } = useAuth();
  const setup = useAuthAction<void>(() => session.setupEnrollment());
  const [showKey, setShowKey] = useState(false);
  const flow = snapshot.flow;
  const deadline = useDeadline(flow?.expiresAt ?? 0);
  const enrollment = session.getEnrollment();
  if (!flow || flow.status !== 'MFA_ENROLLMENT_REQUIRED' || deadline.expired)
    return <MissingChallenge />;
  return (
    <AuthSection
      title="Two-factor authentication"
      subtitle="Scan the QR code using a supported authenticator app such as Google Authenticator. After you scan the QR code, you’ll receive a six-digit confirmation code to enter below."
      backTo={routes.signupVerification}
      feedback={
        setup.error && (
          <AuthFeedback tone="error">
            {authErrorMessage(setup.error)}
          </AuthFeedback>
        )
      }
    >
      {enrollment ? (
        <>
          <div className="auth-enrollment-qr">
            <img
              src={enrollment.qrCodeDataUrl}
              width={256}
              height={256}
              alt="Scan to enroll your Xelen Commerce authenticator"
            />
          </div>
          <button
            type="button"
            className="auth-link auth-centered-link"
            onClick={() => setShowKey((value) => !value)}
          >
            {showKey ? 'Hide setup key' : 'Enter setup key manually'}
          </button>
          {showKey && (
            <p className="auth-secret-key">
              {new URL(enrollment.otpauthUri).searchParams.get('secret')}
            </p>
          )}
          <Link
            className="auth-button auth-button-link"
            to={routes.signupAuthenticatorCode}
          >
            Continue
          </Link>
        </>
      ) : (
        <AuthButton
          loading={setup.pending}
          onClick={() => {
            void setup.run();
          }}
        >
          Create authenticator QR
        </AuthButton>
      )}
    </AuthSection>
  );
}
export function VerificationCodePage({ method }: { method: 'TOTP' | 'SMS' }) {
  usePageTitle(
    method === 'SMS' ? 'SMS verification' : 'Authenticator verification',
  );
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const verify = useAuthAction<string>((code) => session.verify(code));
  const resend = useAuthAction<void>(() => session.resendSms());
  const flow = snapshot.flow;
  const deadline = useDeadline(flow?.expiresAt ?? 0);
  const resendDeadline = useDeadline(flow?.resendAt ?? 0);
  if (!flow || deadline.expired) return <MissingChallenge />;
  if (!flow.availableMethods.includes(method))
    return (
      <AuthSection
        title="Verification unavailable"
        subtitle={
          method === 'SMS'
            ? 'SMS is currently unavailable. Choose another enrolled method.'
            : 'This authenticator method is not available for this challenge.'
        }
      >
        <Link to={routes.verification} className="auth-link">
          Choose verification method
        </Link>
      </AuthSection>
    );
  if (flow.method !== method)
    return <Navigate to={routes.verification} replace />;
  return (
    <AuthSection
      title="Enter your code"
      subtitle={
        method === 'SMS'
          ? `We sent a 6-digit code to ${flow.maskedDestination || 'your enrolled phone'}`
          : 'Open your authenticator app and enter the 6-digit code shown.'
      }
      backTo={
        flow.status === 'MFA_ENROLLMENT_REQUIRED'
          ? routes.signupVerification
          : routes.verification
      }
    >
      <VerificationForm
        pending={verify.pending}
        errorMessage={verify.error ? authErrorMessage(verify.error) : undefined}
        onVerify={async (code) => {
          if (await verify.run(code))
            await navigate(routes.authComplete, { replace: true });
        }}
      />
      {method === 'SMS' ? (
        <>
          <ResendControl
            key={flow.resendAt}
            label="Resend code"
            initialSeconds={resendDeadline.seconds}
            disabled={verify.pending}
            onResend={async () => {
              if (await resend.run())
                return Math.max(
                  0,
                  Math.ceil(
                    ((session.getSnapshot().flow?.resendAt ?? 0) - Date.now()) /
                      1000,
                  ),
                );
              return resend.getError()?.retryAfter ?? 0;
            }}
          />
          {resend.error && (
            <AuthFeedback tone="error">
              {authErrorMessage(resend.error)}
            </AuthFeedback>
          )}
        </>
      ) : (
        <Link to={routes.verification} className="auth-link auth-centered-link">
          Having troubles?
        </Link>
      )}
    </AuthSection>
  );
}
export function SmsVerificationPage() {
  return <VerificationCodePage method="SMS" />;
}
export function AuthenticatorVerificationPage() {
  return <VerificationCodePage method="TOTP" />;
}
export function RecoveryVerificationPage() {
  usePageTitle('Recovery code');
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const verify = useAuthAction<string>((code) => session.verify(code));
  const form = useForm<{ code: string }>({ defaultValues: { code: '' } });
  const deadline = useDeadline(snapshot.flow?.expiresAt ?? 0);
  if (!snapshot.flow || snapshot.flow.method !== 'RECOVERY' || deadline.expired)
    return <MissingChallenge />;
  return (
    <AuthSection
      title="Use a recovery code"
      subtitle="Enter one of the recovery codes you saved when setting up two-factor authentication."
      backTo={routes.verification}
      feedback={
        verify.error && (
          <AuthFeedback tone="error">
            {authErrorMessage(verify.error)}
          </AuthFeedback>
        )
      }
    >
      <form
        className="auth-form"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit(async ({ code }) => {
            try {
              if (await verify.run(code.trim()))
                await navigate(routes.authComplete, { replace: true });
            } finally {
              form.reset();
            }
          })(event);
        }}
      >
        <AuthField
          label="Recovery code"
          kind="text"
          autoComplete="off"
          disabled={verify.pending}
          {...form.register('code', {
            required: 'Enter a recovery code.',
            maxLength: { value: 32, message: 'Check the recovery code.' },
            minLength: { value: 6, message: 'Check the recovery code.' },
          })}
          error={form.formState.errors.code?.message}
        />
        <AuthButton type="submit" loading={verify.pending}>
          Verify
        </AuthButton>
      </form>
    </AuthSection>
  );
}
export function RecoveryCodesPage() {
  usePageTitle('Save your recovery codes');
  const { session, snapshot, user } = useAuth();
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();
  if (snapshot.status === 'anonymous')
    return <Navigate to={routes.login} replace />;
  if (!user) return <SessionPending />;
  if (!snapshot.hasRecoveryCodes)
    return <Navigate to={destination(user)} replace />;
  return (
    <AuthSection
      title="Save your recovery codes"
      subtitle="Store these codes somewhere safe offline. Each code works once. They will not be shown again."
    >
      <div className="auth-recovery-codes">
        {session.getRecoveryCodes().map((code) => (
          <code key={code}>{code}</code>
        ))}
      </div>
      <label className="auth-remember">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
        />
        I have saved my recovery codes securely.
      </label>
      <AuthButton
        disabled={!saved}
        onClick={() => {
          session.acknowledgeRecoveryCodes();
          void navigate(destination(user), { replace: true });
        }}
      >
        Continue
      </AuthButton>
    </AuthSection>
  );
}

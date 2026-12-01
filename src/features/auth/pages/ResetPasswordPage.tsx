import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { useLinkToken } from '../hooks/use-link-token';
import { useAuth } from '../hooks/use-auth';
import { useAuthAction } from '../hooks/use-auth-action';
import { authApi } from '../services/auth-api';
import { authErrorMessage } from '@/lib/api/api-error';
import { useForm, useWatch } from 'react-hook-form';
import { routes } from '@/constants/routes';
import { AuthButton } from '../components/AuthButton';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthField } from '../components/AuthField';
import { AuthSection } from '../components/AuthSection';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { usePageTitle } from '../hooks/use-page-title';
import { resetPasswordSchema } from '../schemas/auth-schemas';
import type { ResetPasswordValues } from '../schemas/auth-schemas';

export function ResetPasswordPage() {
  const { token, version } = useLinkToken();
  return <ResetPasswordScreen key={version} token={token} />;
}
function ResetPasswordScreen({ token }: { token: string }) {
  usePageTitle('Create new password');
  const descriptionId = useId();
  const { session } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const request = useAuthAction<ResetPasswordValues>(async (values) => {
    await authApi.resetPassword(token, values);
    session.passwordChanged();
    setSubmitted(true);
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const password = useWatch({ control, name: 'password' });
  return (
    <AuthSection
      title="Create new password"
      backTo={routes.checkEmail}
      feedback={
        request.error && (
          <AuthFeedback tone="error">
            {authErrorMessage(request.error)}
          </AuthFeedback>
        )
      }
    >
      {!token ? (
        <p>
          Open your password reset email or{' '}
          <Link className="auth-link" to={routes.forgotPassword}>
            request a new link
          </Link>
          .
        </p>
      ) : submitted ? (
        <>
          <AuthFeedback>
            Your password has been changed. All previous sessions were revoked.
          </AuthFeedback>
          <Link to={routes.login} className="auth-link auth-centered-link">
            Return to login
          </Link>
        </>
      ) : (
        <form
          className="auth-form"
          noValidate
          onSubmit={(event) => {
            void handleSubmit(async (values) => {
              try {
                await request.run(values);
              } finally {
                reset();
              }
            })(event);
          }}
        >
          <div className="auth-fields">
            <div>
              <AuthField
                label="Password"
                disabled={request.pending}
                kind="password"
                autoComplete="new-password"
                placeholder="Enter your new password"
                aria-describedby={descriptionId}
                {...register('password')}
                error={
                  errors.password?.message ??
                  request.error?.fields?.password?.[0]
                }
              />
              <PasswordRequirements password={password} id={descriptionId} />
            </div>
            <AuthField
              label="Confirm password"
              disabled={request.pending}
              kind="password"
              autoComplete="new-password"
              placeholder="Confirm your new password"
              {...register('confirmPassword')}
              error={
                errors.confirmPassword?.message ??
                request.error?.fields?.confirmPassword?.[0]
              }
            />
          </div>
          <AuthButton type="submit" loading={request.pending}>
            Reset password
          </AuthButton>
        </form>
      )}
    </AuthSection>
  );
}

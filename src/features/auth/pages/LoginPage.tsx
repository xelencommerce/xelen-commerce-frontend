import { Link, useNavigate } from 'react-router';
import { routes } from '@/constants/routes';
import { authErrorMessage } from '@/lib/api/api-error';
import { AuthSection } from '../components/AuthSection';
import { GuestOnly } from '../components/AuthenticationState';
import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/use-auth';
import { useAuthAction } from '../hooks/use-auth-action';
import { usePageTitle } from '../hooks/use-page-title';
import type { LoginValues } from '../schemas/auth-schemas';
export function LoginPage() {
  usePageTitle('Login');
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const login = useAuthAction<LoginValues>(
    (values) => session.login(values),
    'Signing in…',
  );
  const error =
    login.error ??
    (snapshot.status === 'anonymous' ? snapshot.error : undefined);
  return (
    <GuestOnly eager>
      <AuthSection
        title="Welcome back"
        subtitle="Log in to manage your store, orders and messages."
      >
        <LoginForm
          pending={login.pending}
          errorMessage={error ? authErrorMessage(error) : undefined}
          fieldErrors={login.error?.fields}
          onSubmitCredentials={async (values) => {
            if (await login.run(values))
              await navigate(
                session.getSnapshot().status === 'ready'
                  ? routes.authComplete
                  : session.getSnapshot().flow?.status ===
                      'MFA_ENROLLMENT_REQUIRED'
                    ? routes.signupVerification
                    : routes.verification,
              );
          }}
        />
        {login.error && (
          <Link
            to={routes.registrationEmail}
            className="auth-link auth-centered-link"
          >
            Resend verification email
          </Link>
        )}
        <p className="auth-signup-prompt">
          Don’t have a store yet?{' '}
          <Link to={routes.register} className="auth-link auth-link--green">
            Create your store
          </Link>
        </p>
      </AuthSection>
    </GuestOnly>
  );
}

import { Link, useNavigate } from 'react-router';
import { routes } from '@/constants/routes';
import { authErrorMessage } from '@/lib/api/api-error';
import { AuthSection } from '../../components/AuthSection';
import { AuthFeedback } from '../../components/AuthFeedback';
import { GuestOnly } from '../../components/AuthenticationState';
import { SignupForm } from '../../components/signup/SignupForm';
import { useAuth } from '../../hooks/use-auth';
import { useAuthAction } from '../../hooks/use-auth-action';
import { authApi } from '../../services/auth-api';
import { usePageTitle } from '../../hooks/use-page-title';
import type { SignupValues } from '../../schemas/signup-schemas';
import '../../styles/signup.css';
export function RegisterPage() {
  usePageTitle('Sign up');
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const signup = useAuthAction<SignupValues>(async (values) => {
    const result = await authApi.register(values);
    session.setEmail(values.email, result.resendAfter ?? 0);
  });
  return (
    <GuestOnly>
      <AuthSection
        title="Sign up to Zellen"
        subtitle="Enter your personal data to create an account."
        feedback={
          signup.error && (
            <AuthFeedback tone="error">
              {authErrorMessage(signup.error)}
            </AuthFeedback>
          )
        }
      >
        <SignupForm
          email={snapshot.email}
          pending={signup.pending}
          fieldErrors={signup.error?.fields}
          onSubmitCredentials={async (values) => {
            if (await signup.run(values))
              await navigate(routes.registrationEmail);
          }}
        />
        <p className="auth-signup-prompt">
          Already have a store?{' '}
          <Link to={routes.login} className="auth-link auth-link--green">
            Log in
          </Link>
        </p>
      </AuthSection>
    </GuestOnly>
  );
}

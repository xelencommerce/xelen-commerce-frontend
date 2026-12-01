import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { routes } from '@/constants/routes';
import { authErrorMessage } from '@/lib/api/api-error';
import { AuthSection } from '../../components/AuthSection';
import { AuthButton } from '../../components/AuthButton';
import { AuthFeedback } from '../../components/AuthFeedback';
import { MissingChallenge } from '../../components/AuthenticationState';
import { PhoneField } from '../../components/signup/PhoneField';
import { useDeadline } from '../../hooks/use-deadline';
import { useAuth } from '../../hooks/use-auth';
import { useAuthAction } from '../../hooks/use-auth-action';
import { phoneSchema } from '../../schemas/signup-schemas';
import '../../styles/signup.css';
export function PhoneEnrollmentPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { session, snapshot } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('US');
  const [error, setError] = useState('');
  const send = useAuthAction<string>((value) =>
    session.selectMethod('SMS', value),
  );
  const deadline = useDeadline(snapshot.flow?.expiresAt ?? 0);
  if (!snapshot.flow || deadline.expired) return <MissingChallenge />;
  if (!snapshot.flow.availableMethods.includes('SMS'))
    return (
      <AuthSection
        title="SMS is unavailable"
        subtitle="Choose an available authenticator method to continue."
      >
        <Link to={routes.signupVerification} className="auth-link">
          Choose verification method
        </Link>
      </AuthSection>
    );
  return (
    <AuthSection
      title="Two-factor authentication"
      subtitle="Connect your mobile phone number"
      backTo={routes.signupVerification}
      feedback={
        send.error && (
          <AuthFeedback tone="error">
            {authErrorMessage(send.error)}
          </AuthFeedback>
        )
      }
    >
      <form
        className="auth-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const result = phoneSchema.safeParse({ country, phone });
          if (!result.success) {
            setError('Enter a valid phone number.');
            return;
          }
          setError('');
          void send.run(result.data.phone).then((success) => {
            if (success) void navigate(routes.signupSms);
          });
        }}
      >
        <PhoneField
          onBlur={() => undefined}
          inputRef={(input) => {
            inputRef.current = input;
          }}
          country={country}
          onCountryChange={setCountry}
          value={phone}
          onChange={setPhone}
          error={error || undefined}
        />
        <AuthButton type="submit" loading={send.pending}>
          Continue
        </AuthButton>
      </form>
    </AuthSection>
  );
}

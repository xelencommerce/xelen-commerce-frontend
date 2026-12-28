import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { loginSchema } from '../schemas/auth-schemas';
import type { LoginValues } from '../schemas/auth-schemas';
import { Link } from 'react-router';
import { ChevronDown } from 'lucide-react';
import { routes } from '@/constants/routes';
import { AuthButton } from './AuthButton';
import { AuthField } from './AuthField';
import { AuthFeedback } from './AuthFeedback';

export function LoginForm({
  onContinue,
  errorMessage,
  pending = false,
  onSubmitCredentials,
  fieldErrors,
}: {
  onContinue?: (email: string) => void;
  onSubmitCredentials?: (values: LoginValues) => Promise<void>;
  pending?: boolean;
  fieldErrors?: Record<string, string[]> | undefined;
  errorMessage?: string | undefined;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });
  return (
    <>
      {errorMessage && <AuthFeedback tone="error">{errorMessage}</AuthFeedback>}
      <form
        className="auth-form"
        noValidate
        onSubmit={(event) => {
          void handleSubmit(async (values) => {
            try {
              if (onSubmitCredentials) await onSubmitCredentials(values);
              else onContinue?.(values.email);
            } finally {
              reset({
                email: values.email,
                password: '',
                remember: values.remember,
              });
            }
          })(event);
        }}
      >
        <div className="auth-fields">
          <AuthField
            label="Email"
            disabled={pending}
            autoComplete="username"
            placeholder="olaf@apexretail.com"
            {...register('email')}
            error={errors.email?.message ?? fieldErrors?.email?.[0]}
            invalid={Boolean(errorMessage)}
          />
          <AuthField
            label="Password"
            kind="password"
            disabled={pending}
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register('password')}
            error={errors.password?.message ?? fieldErrors?.password?.[0]}
            invalid={Boolean(errorMessage)}
          />
          <div className="auth-login-options">
            <div className="auth-remember">
              <label>
                <input
                  type="checkbox"
                  className="auth-checkbox"
                  {...register('remember')}
                />
                <span>Remember me for</span>
              </label>
              <span className="auth-remember-duration">
                <select aria-label="Remember me duration" defaultValue="30">
                  <option value="30">30 days</option>
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </div>
            <Link to={routes.forgotPassword} className="auth-link">
              Forgot password?
            </Link>
          </div>
        </div>
        <AuthButton type="submit" loading={pending}>
          Log in
        </AuthButton>
      </form>
    </>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { AuthButton } from '../AuthButton';
import { AuthField } from '../AuthField';
import { PasswordRequirements } from '../PasswordRequirements';
import { signupSchema } from '../../schemas/signup-schemas';
import type { SignupValues } from '../../schemas/signup-schemas';

export function SignupForm({
  email = '',
  onContinue,
  onSubmitCredentials,
  pending = false,
  fieldErrors,
}: {
  email?: string;
  onContinue?: (email: string) => void;
  onSubmitCredentials?: (values: SignupValues) => Promise<void>;
  pending?: boolean;
  fieldErrors?: Record<string, string[]> | undefined;
}) {
  const requirementsId = useId();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email, password: '', confirmPassword: '' },
  });
  const password = useWatch({ control, name: 'password' });
  return (
    <form
      className="auth-form"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(async (values) => {
          try {
            if (onSubmitCredentials) await onSubmitCredentials(values);
            else onContinue?.(values.email);
          } finally {
            reset({ email: values.email, password: '', confirmPassword: '' });
          }
        })(event);
      }}
    >
      <div className="auth-fields">
        <AuthField
          label="Email"
          disabled={pending}
          autoComplete="email"
          placeholder="Enter your email"
          {...register('email')}
          error={errors.email?.message ?? fieldErrors?.email?.[0]}
        />
        <div>
          <AuthField
            label="Create password"
            kind="password"
            disabled={pending}
            autoComplete="new-password"
            placeholder="Create a password"
            aria-describedby={requirementsId}
            {...register('password')}
            invalid={Boolean(errors.password || fieldErrors?.password)}
            error={errors.password?.message ?? fieldErrors?.password?.[0]}
          />
          <PasswordRequirements id={requirementsId} password={password} />
        </div>
        <AuthField
          label="Confirm password"
          kind="password"
          disabled={pending}
          autoComplete="new-password"
          placeholder="Confirm your password"
          {...register('confirmPassword')}
          error={
            errors.confirmPassword?.message ?? fieldErrors?.confirmPassword?.[0]
          }
        />
      </div>
      <AuthButton type="submit" loading={pending}>
        Sign up
      </AuthButton>
    </form>
  );
}

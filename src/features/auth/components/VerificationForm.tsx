import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { verificationSchema } from '../schemas/auth-schemas';
import type { VerificationValues } from '../schemas/auth-schemas';
import { AuthButton } from './AuthButton';
import { AuthFeedback } from './AuthFeedback';
import { OtpInput } from './OtpInput';

export function VerificationForm({
  errorMessage,
  onComplete,
  previewMessage,
  onVerify,
  pending = false,
}: {
  errorMessage?: string | undefined;
  onVerify?: (code: string) => Promise<void>;
  pending?: boolean;
  onComplete?: () => void;
  previewMessage?: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  const { control, handleSubmit, reset } = useForm<VerificationValues>({
    resolver: zodResolver(verificationSchema),
    defaultValues: { code: '' },
  });
  return (
    <>
      {(!onVerify || errorMessage) && (
        <AuthFeedback tone={errorMessage ? 'error' : 'preview'}>
          {errorMessage ??
            previewMessage ??
            (submitted
              ? 'Preview complete. Your code was not verified and you are not signed in.'
              : 'Frontend preview. Use example digits only; no code is verified.')}
        </AuthFeedback>
      )}
      <form
        className="auth-form"
        noValidate
        onSubmit={(event) => {
          void handleSubmit(async ({ code }) => {
            try {
              if (onVerify) await onVerify(code);
              else if (onComplete) onComplete();
              else setSubmitted(true);
            } finally {
              reset();
            }
          })(event);
        }}
      >
        <Controller
          name="code"
          control={control}
          render={({ field, fieldState }) => (
            <OtpInput
              disabled={pending}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              error={fieldState.error?.message}
              invalid={Boolean(errorMessage)}
            />
          )}
        />
        <AuthButton type="submit" loading={pending}>
          Verify
        </AuthButton>
      </form>
    </>
  );
}

import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .email('Enter a valid email address.')
  .max(254, 'Use at most 254 characters.')
  .toLowerCase();

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(128, 'Use at most 128 characters.'),
  remember: z.boolean(),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });
export const verificationSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the complete 6-digit code.'),
});

export const passwordRequirements = [
  { label: '8+ characters', test: (value: string) => [...value].length >= 8 },
  { label: 'One uppercase', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'One number', test: (value: string) => /[0-9]/.test(value) },
  {
    label: 'One special character',
    test: (value: string) => /[^a-zA-Z0-9\s]/.test(value),
  },
] as const;

export const newPasswordSchema = z
  .string()
  .max(128, 'Use at most 128 characters.')
  .refine(
    (value) =>
      passwordRequirements.every((requirement) => requirement.test(value)),
    'Meet all four password requirements.',
  );

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z
      .string()
      .min(1, 'Confirm your password.')
      .max(128, 'Use at most 128 characters.'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match.',
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type VerificationValues = z.infer<typeof verificationSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

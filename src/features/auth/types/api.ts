import { z } from 'zod';
export const factorSchema = z.enum(['TOTP', 'SMS', 'RECOVERY']);
export type Factor = z.infer<typeof factorSchema>;
export const acceptedSchema = z.object({
  status: z.literal('REQUEST_ACCEPTED'),
  message: z.string(),
  resendAfter: z.number().nonnegative().optional(),
});
export const challengeSchema = z.object({
  status: z.enum(['MFA_REQUIRED', 'MFA_ENROLLMENT_REQUIRED']),
  challengeToken: z.string(),
  expiresIn: z.number(),
  availableMethods: z.array(factorSchema),
  unavailableMethods: z
    .array(
      z.object({
        method: z.literal('SMS'),
        code: z.literal('SMS_UNAVAILABLE'),
      }),
    )
    .optional(),
});
export type Challenge = z.infer<typeof challengeSchema>;
export const registrationSchema = acceptedSchema.extend({
  registrationFlowId: z.uuid(),
  expiresIn: z.number().nonnegative(),
});
export const registrationStatusSchema = z.object({
  status: z.enum(['PENDING', 'VERIFIED', 'CLAIMED', 'EXPIRED']),
  expiresIn: z.number().nonnegative(),
  email: z.string().optional(),
  resendAfter: z.number().nonnegative().optional(),
});
export const emailVerifiedSchema = z.union([
  z.object({ status: z.literal('EMAIL_VERIFIED') }),
  challengeSchema,
]);
export const registrationClaimSchema = z.union([
  challengeSchema,
  z.object({ status: z.literal('SIGN_IN_REQUIRED') }),
]);
export const factorResponseSchema = z.object({
  status: z.enum(['CODE_REQUIRED', 'CODE_SENT']),
  method: factorSchema,
  maskedDestination: z.string().optional(),
  resendAfter: z.number().optional(),
});
export const enrollmentSchema = z.object({
  status: z.literal('ENROLLMENT_PENDING'),
  otpauthUri: z.string().startsWith('otpauth://totp/'),
  qrCodeDataUrl: z.string().startsWith('data:image/png;base64,'),
  expiresIn: z.number(),
});
export type Enrollment = z.infer<typeof enrollmentSchema>;
export const authenticatedSchema = z.object({
  status: z.literal('AUTHENTICATED'),
  accessToken: z.string(),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number(),
  csrfToken: z.string(),
  recoveryCodes: z.array(z.string()).optional(),
});
export const userSchema = z
  .object({
    id: z.string(),
    email: z.string(),
    roles: z.array(z.string()),
    permissions: z.array(z.string()),
    memberships: z.array(
      z.object({
        tenantId: z.string(),
        name: z.string().nullable().optional(),
        status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']).optional(),
        role: z.string(),
        permissions: z.array(z.string()),
      }),
    ),
    dashboard: z.string(),
    mfaVerified: z.boolean(),
    emailVerified: z.literal(true),
    mfaMethod: factorSchema.nullable(),
    stagingReview: z.object({ expiresAt: z.iso.datetime() }).optional(),
  })
  .superRefine((user, context) => {
    const review =
      user.mfaMethod === null &&
      !user.mfaVerified &&
      user.roles.includes('SUPER_ADMIN') &&
      Boolean(user.stagingReview);
    const mfa =
      user.mfaMethod !== null && user.mfaVerified && !user.stagingReview;
    if (!review && !mfa)
      context.addIssue({
        code: 'custom',
        message: 'Invalid authentication assurance.',
      });
  });
export type CurrentUser = z.infer<typeof userSchema>;
export const csrfSchema = z.object({ csrfToken: z.string() });
export const statusSchema = z.object({
  status: z.enum(['PASSWORD_CHANGED', 'SIGNED_OUT']),
});
export const authKeys = {
  all: ['auth'] as const,
  me: (generation: number) => ['auth', 'me', generation] as const,
  registration: (id: string | undefined) =>
    ['auth', 'registration', id] as const,
};

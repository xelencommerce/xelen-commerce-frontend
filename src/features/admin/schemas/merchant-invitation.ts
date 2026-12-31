import { z } from 'zod';
import { isPossiblePhoneNumber, isSupportedCountry } from 'libphonenumber-js';
import {
  invitationCountries,
  invitationIndustries,
  invitationPlans,
} from '../data/merchant-invitation';

export const merchantBusinessSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(1, 'Enter the business name.')
    .max(200, 'Use at most 200 characters.'),
  industry: z
    .string()
    .refine(
      (v) => invitationIndustries.some((i) => i === v),
      'Select the industry.',
    ),
  country: z
    .string()
    .refine(
      (v) => invitationCountries.some((c) => c.value === v),
      'Select a country.',
    ),
});

export const merchantContactSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Enter the full name.')
      .max(200, 'Use at most 200 characters.'),
    email: z
      .email('Enter a valid email address.')
      .max(254, 'Use at most 254 characters.'),
    phone: z.string().trim().min(1, 'Enter the phone number.'),
    phoneCountry: z
      .string()
      .refine(isSupportedCountry, 'Select a phone country.'),
  })
  .superRefine((v, ctx) => {
    if (
      isSupportedCountry(v.phoneCountry) &&
      !isPossiblePhoneNumber(v.phone, v.phoneCountry)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'Enter a valid phone number.',
      });
  });

export const merchantPlanSchema = z
  .string()
  .refine(
    (v) => invitationPlans.some((p) => p.id === v),
    'Select a subscription plan.',
  );

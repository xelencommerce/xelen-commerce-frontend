import { z } from 'zod';
import { apiClient, apiData } from '@/lib/api/client';
export const businessProfileSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  businessName: z.string(),
  industry: z.string(),
  otherIndustry: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
const merchantSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']),
  profile: businessProfileSchema.nullable(),
});
export type BusinessProfile = z.infer<typeof businessProfileSchema>;
export type BusinessProfileInput = {
  businessName: string;
  industry: string;
  otherIndustry?: string;
};
export const profileApi = {
  get: (tenantId: string, signal?: AbortSignal) =>
    apiData(
      apiClient,
      {
        url: `/merchants/${encodeURIComponent(tenantId)}/business-profile`,
        authRequired: true,
        ...(signal ? { signal } : {}),
      },
      (value) => merchantSchema.parse(value),
    ),
  update: (tenantId: string, data: BusinessProfileInput) =>
    apiData(
      apiClient,
      {
        method: 'PATCH',
        url: `/merchants/${encodeURIComponent(tenantId)}/business-profile`,
        data,
        authRequired: true,
      },
      (value) => businessProfileSchema.parse(value),
    ),
};

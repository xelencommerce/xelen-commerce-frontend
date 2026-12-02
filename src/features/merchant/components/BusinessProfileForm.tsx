import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { industries } from '@/constants/industries';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAppActivity } from '@/hooks/use-app-activity';
import { useAuth } from '@/features/auth';
import { ApiError, authErrorMessage, toApiError } from '@/lib/api/api-error';
import { profileApi, type BusinessProfile } from '../services/profile-api';
const schema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(1, 'Enter your business name.')
      .max(200, 'Use 200 characters or fewer.'),
    industry: z
      .string()
      .refine(
        (value) => (industries as readonly string[]).includes(value),
        'Choose an industry.',
      ),
    otherIndustry: z
      .string()
      .trim()
      .max(1000, 'Use 1,000 characters or fewer.'),
  })
  .superRefine((value, context) => {
    if (value.industry === 'Other' && !value.otherIndustry)
      context.addIssue({
        code: 'custom',
        path: ['otherIndustry'],
        message: 'Describe your industry.',
      });
  });
type Values = z.infer<typeof schema>;
export function BusinessProfileForm({
  tenantId,
  initial,
}: {
  tenantId: string;
  initial: BusinessProfile | null;
}) {
  const { session, snapshot } = useAuth();
  const queries = useQueryClient();
  const activity = useAppActivity();
  const releases = useRef(new Set<() => void>());
  const submitting = useRef(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const pending = releases.current;
    return () => {
      pending.forEach((release) => release());
      pending.clear();
    };
  }, []);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      businessName: initial?.businessName ?? '',
      industry: initial?.industry ?? '',
      otherIndustry: initial?.otherIndustry ?? '',
    },
  });
  const save = useMutation({
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    mutationFn: async (values: Values) => {
      const generation = snapshot.generation;
      const release = activity.begin('Saving your business profile…');
      releases.current.add(release);
      try {
        await profileApi.update(tenantId, {
          businessName: values.businessName,
          industry: values.industry,
          ...(values.industry === 'Other'
            ? { otherIndustry: values.otherIndustry }
            : {}),
        });
        if (generation !== session.generation())
          throw new ApiError(
            'Your session changed.',
            'http',
            401,
            'AUTHENTICATION_REQUIRED',
          );
        await Promise.all([
          queries.invalidateQueries({
            queryKey: ['tenant', tenantId, 'business-profile'],
          }),
          queries.invalidateQueries({ queryKey: ['auth', 'me', generation] }),
        ]);
      } finally {
        release();
        releases.current.delete(release);
      }
    },
  });
  const industry = useWatch({ control: form.control, name: 'industry' });
  const error = save.error ? toApiError(save.error) : undefined;
  return (
    <form
      className="merchant-profile-form"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit(async (values) => {
          if (submitting.current) return;
          submitting.current = true;
          setSaved(false);
          try {
            await save.mutateAsync(values);
            setSaved(true);
          } catch {
            /* Render the sanitized error below. */
          } finally {
            submitting.current = false;
          }
        })(event);
      }}
    >
      {error && (
        <p role="alert" className="merchant-error">
          {authErrorMessage(error)}
        </p>
      )}
      {saved && (
        <p role="status" className="merchant-success">
          Business profile saved.
        </p>
      )}
      <label htmlFor="business-name">Business name</label>
      <Input
        id="business-name"
        autoComplete="organization"
        disabled={save.isPending}
        {...form.register('businessName')}
        aria-invalid={Boolean(
          form.formState.errors.businessName || error?.fields?.businessName,
        )}
        aria-describedby="business-name-error"
      />
      <span id="business-name-error" className="merchant-error">
        {form.formState.errors.businessName?.message ??
          error?.fields?.businessName?.[0]}
      </span>
      <label htmlFor="business-industry">Industry</label>
      <select
        id="business-industry"
        disabled={save.isPending}
        {...form.register('industry')}
        aria-invalid={Boolean(form.formState.errors.industry)}
        aria-describedby="business-industry-error"
      >
        <option value="">Select your industry</option>
        {industries.map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
      <span id="business-industry-error" className="merchant-error">
        {form.formState.errors.industry?.message ??
          error?.fields?.industry?.[0]}
      </span>
      {industry === 'Other' && (
        <>
          <label htmlFor="business-other">Describe your industry</label>
          <textarea
            id="business-other"
            disabled={save.isPending}
            rows={3}
            {...form.register('otherIndustry')}
            aria-invalid={Boolean(form.formState.errors.otherIndustry)}
            aria-describedby="business-other-error"
          />
          <span id="business-other-error" className="merchant-error">
            {form.formState.errors.otherIndustry?.message ??
              error?.fields?.otherIndustry?.[0]}
          </span>
        </>
      )}
      <Button type="submit" loading={save.isPending}>
        Save business profile
      </Button>
    </form>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '@/api/client';
import { ErrorState, PageHeader } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { applyServerErrors } from '@/lib/forms';
import { usd } from '@/lib/format';
import { toast } from 'sonner';

const urlOrEmpty = z.string().trim().max(500).refine((v) => v === '' || /^https?:\/\/.+\..+/i.test(v), 'Enter a full address starting with http:// or https://');

const profileSchema = z.object({
  agencyName: z.string().trim().max(120, 'Use at most 120 characters'),
  logoUrl: urlOrEmpty,
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #4f46e5'),
  website: urlOrEmpty,
  address: z.string().trim().max(300, 'Use at most 300 characters'),
  contactEmail: z.union([z.email('Enter a valid email address'), z.literal('')]),
  contactPhone: z.string().trim().max(40, 'Use at most 40 characters'),
  services: z.string().max(1500, 'Use at most 1500 characters'),
  signature: z.string().max(2000, 'Use at most 2000 characters'),
});
type ProfileValues = z.infer<typeof profileSchema>;

const budgetSchema = z.object({
  monthlyBudget: z
    .string()
    .trim()
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100000), 'Enter an amount from 0 to 100000'),
});
type BudgetValues = z.infer<typeof budgetSchema>;

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading settings">
      <Skeleton className="h-96" />
      <Skeleton className="h-64" />
    </div>
  );
}

export default function SettingsPage() {
  const q = useSettings();
  const update = useUpdateSettings();

  const profile = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onChange',
    defaultValues: { agencyName: '', logoUrl: '', brandColor: '#4f46e5', website: '', address: '', contactEmail: '', contactPhone: '', services: '', signature: '' },
  });
  const budget = useForm<BudgetValues>({ resolver: zodResolver(budgetSchema), mode: 'onChange', defaultValues: { monthlyBudget: '' } });

  const s = q.data;
  useEffect(() => {
    if (!s) return;
    profile.reset({ agencyName: s.agencyName, logoUrl: s.logoUrl, brandColor: s.brandColor, website: s.website, address: s.address, contactEmail: s.contactEmail, contactPhone: s.contactPhone, services: s.services, signature: s.signature });
    budget.reset({ monthlyBudget: s.monthlyBudget ? String(s.monthlyBudget) : '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.agencyName, s?.logoUrl, s?.brandColor, s?.website, s?.address, s?.contactEmail, s?.contactPhone, s?.services, s?.signature, s?.monthlyBudget]);

  const saveProfile = profile.handleSubmit(async (v) => {
    try {
      await update.mutateAsync(v);
    } catch (err) {
      if (!applyServerErrors(err, profile.setError, Object.keys(v))) toast.error(errorMessage(err));
    }
  });
  const saveBudget = budget.handleSubmit(async (v) => {
    try {
      await update.mutateAsync({ monthlyBudget: v.monthlyBudget === '' ? 0 : Number(v.monthlyBudget) });
    } catch (err) {
      if (!applyServerErrors(err, budget.setError, ['monthlyBudget'])) toast.error(errorMessage(err));
    }
  });

  const color = profile.watch('brandColor');

  return (
    <>
      <PageHeader title="Settings" description="Your agency details and spending limit." />

      {q.isPending ? (
        <SettingsSkeleton />
      ) : q.isError ? (
        <ErrorState error={q.error} title="Could not load settings" onRetry={() => void q.refetch()} />
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Agency profile</CardTitle>
              <CardDescription>Used for the app colour and later in reports and emails. An address is required in outreach emails.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} noValidate className="flex flex-col gap-4">
                <Field label="Agency name" error={profile.formState.errors.agencyName?.message}>
                  {(a) => <Input {...a} {...profile.register('agencyName')} />}
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Website" error={profile.formState.errors.website?.message}>
                    {(a) => <Input inputMode="url" placeholder="https://" {...a} {...profile.register('website')} />}
                  </Field>
                  <Field label="Logo address (URL)" error={profile.formState.errors.logoUrl?.message}>
                    {(a) => <Input inputMode="url" placeholder="https://" {...a} {...profile.register('logoUrl')} />}
                  </Field>
                </div>
                <Field label="Brand colour" error={profile.formState.errors.brandColor?.message} hint="The one accent colour used across the app.">
                  {(a) => (
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        aria-label="Pick brand colour"
                        value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#4f46e5'}
                        onChange={(e) => profile.setValue('brandColor', e.target.value, { shouldDirty: true, shouldValidate: true })}
                        className="h-11 w-14 cursor-pointer rounded-md border bg-surface p-1 sm:h-9"
                      />
                      <Input className="max-w-40 font-mono" {...a} {...profile.register('brandColor')} />
                    </div>
                  )}
                </Field>
                <Field label="Business address" error={profile.formState.errors.address?.message}>
                  {(a) => <Input autoComplete="street-address" {...a} {...profile.register('address')} />}
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Contact email (reports and replies)" error={profile.formState.errors.contactEmail?.message}>
                    {(a) => <Input type="email" {...a} {...profile.register('contactEmail')} />}
                  </Field>
                  <Field label="Contact phone" error={profile.formState.errors.contactPhone?.message}>
                    {(a) => <Input type="tel" {...a} {...profile.register('contactPhone')} />}
                  </Field>
                </div>
                <Field label="Your services" error={profile.formState.errors.services?.message} hint="One per line. Shown in the PDF report under How we can help.">
                  {(a) => <Textarea rows={4} {...a} {...profile.register('services')} />}
                </Field>
                <Field label="Email signature" error={profile.formState.errors.signature?.message}>
                  {(a) => <Textarea rows={4} {...a} {...profile.register('signature')} />}
                </Field>
                <div>
                  <Button type="submit" loading={update.isPending && profile.formState.isSubmitting} disabled={!profile.formState.isDirty || !profile.formState.isValid}>
                    Save profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Spending limit</CardTitle>
              <CardDescription>
                Paid Google calls are blocked once this monthly budget is reached. Spent this month: <strong>{usd(s!.monthSpendUsd)}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveBudget} noValidate className="flex flex-col gap-4">
                <Field label="Monthly budget (USD)" error={budget.formState.errors.monthlyBudget?.message} hint="Leave empty or 0 for no limit." className="max-w-xs">
                  {(a) => <Input inputMode="decimal" placeholder="No limit" {...a} {...budget.register('monthlyBudget')} />}
                </Field>
                <div>
                  <Button type="submit" loading={update.isPending && budget.formState.isSubmitting} disabled={!budget.formState.isDirty || !budget.formState.isValid}>
                    Save limit
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError, errorMessage } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { useCreateLead } from '@/hooks/useLeads';
import { applyServerErrors } from '@/lib/forms';

const schema = z.object({
  businessName: z.string().trim().min(1, 'Enter the business name').max(200),
  websiteUrl: z
    .string()
    .trim()
    .min(3, 'Enter the website address')
    .refine((v) => /^(https?:\/\/)?[^\s/$.?#][^\s]*\.[^\s]{2,}$/i.test(v), 'Enter a valid website address, for example example.com'),
  email: z.union([z.email('Enter a valid email address'), z.literal('')]),
  phone: z.string().trim().max(40),
  niche: z.string().trim().max(100),
  country: z.string().trim().max(100),
  city: z.string().trim().max(100),
});
type Values = z.infer<typeof schema>;

export function AddLeadDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const navigate = useNavigate();
  const create = useCreateLead();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isValid },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: { businessName: '', websiteUrl: '', email: '', phone: '', niche: '', country: '', city: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setDuplicate(null);
    try {
      const lead = await create.mutateAsync(values);
      setOpen(false);
      reset();
      navigate(`/leads/${lead.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setDuplicate((err.details as { leadId?: string } | undefined)?.leadId ?? '');
        return;
      }
      if (!applyServerErrors(err, setError, ['businessName', 'websiteUrl', 'email', 'phone'])) setFormError(errorMessage(err));
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setDuplicate(null);
          setFormError(null);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title="Add a lead" description="Add a business manually. You can audit it right after.">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-md border border-critical/30 bg-critical-soft p-3 text-sm text-critical">
              {formError}
            </p>
          )}
          {duplicate !== null && (
            <p role="alert" className="rounded-md border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
              A lead with this website already exists.{' '}
              {duplicate && (
                <Link to={`/leads/${duplicate}`} onClick={() => setOpen(false)} className="font-medium underline underline-offset-4">
                  Open it
                </Link>
              )}
            </p>
          )}
          <Field label="Business name" error={errors.businessName?.message}>
            {(a) => <Input autoFocus {...a} {...register('businessName')} />}
          </Field>
          <Field label="Website" error={errors.websiteUrl?.message} hint="For example example.com">
            {(a) => <Input inputMode="url" autoCapitalize="none" {...a} {...register('websiteUrl')} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email (optional)" error={errors.email?.message}>
              {(a) => <Input type="email" {...a} {...register('email')} />}
            </Field>
            <Field label="Phone (optional)" error={errors.phone?.message}>
              {(a) => <Input type="tel" {...a} {...register('phone')} />}
            </Field>
            <Field label="Niche (optional)" error={errors.niche?.message}>
              {(a) => <Input {...a} {...register('niche')} />}
            </Field>
            <Field label="City (optional)" error={errors.city?.message}>
              {(a) => <Input {...a} {...register('city')} />}
            </Field>
          </div>
          <Field label="Country (optional)" error={errors.country?.message}>
            {(a) => <Input {...a} {...register('country')} />}
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending} disabled={!isValid}>
              Add lead
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

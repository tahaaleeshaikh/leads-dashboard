import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { authApi } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { PasswordInput } from '@/components/shared/password-input';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/useAuth';
import { applyServerErrors } from '@/lib/forms';
import { AuthLayout } from './AuthLayout';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Use at most 80 characters'),
  email: z.email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(128, 'Use at most 128 characters'),
});
type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: signUp } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const open = useQuery({ queryKey: ['registration-open'], queryFn: authApi.registrationOpen });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isValid },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), mode: 'onChange', defaultValues: { name: '', email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signUp(values); // PublicOnly sends new owners to Settings once the session is set
    } catch (err) {
      if (!applyServerErrors(err, setError, ['name', 'email', 'password'])) setFormError(errorMessage(err));
    }
  });

  const footer = (
    <>
      Already have an account?{' '}
      <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
        Sign in
      </Link>
    </>
  );

  if (open.isPending) {
    return (
      <AuthLayout title="Create your account" description="Loading..." footer={footer}>
        <Skeleton className="h-40 w-full" />
      </AuthLayout>
    );
  }

  if (open.data && !open.data.open) {
    return (
      <AuthLayout title="Registration is closed" description="This workspace already has an owner." footer={footer}>
        <p className="text-sm text-muted-foreground">Ask the account owner to give you access, or sign in if you already have an account.</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" description="The first account becomes the owner of this workspace." footer={footer}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-md border border-critical/30 bg-critical-soft p-3 text-sm text-critical">
            {formError}
          </p>
        )}
        <Field label="Your name" error={errors.name?.message}>
          {(a) => <Input autoComplete="name" autoFocus {...a} {...register('name')} />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(a) => <Input type="email" autoComplete="email" {...a} {...register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters.">
          {(a) => <PasswordInput autoComplete="new-password" {...a} {...register('password')} />}
        </Field>
        <Button type="submit" loading={isSubmitting} disabled={!isValid}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}

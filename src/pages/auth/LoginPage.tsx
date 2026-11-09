import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { errorMessage } from '@/api/client';
import { PasswordInput } from '@/components/shared/password-input';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { applyServerErrors } from '@/lib/forms';
import { AuthLayout } from './AuthLayout';

export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isValid },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), mode: 'onChange', defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login(values); // PublicOnly redirects once the session is set
    } catch (err) {
      if (!applyServerErrors(err, setError, ['email', 'password'])) setFormError(errorMessage(err));
    }
  });

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back. Enter your details to open your dashboard."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-md border border-critical/30 bg-critical-soft p-3 text-sm text-critical">
            {formError}
          </p>
        )}
        <Field label="Email" error={errors.email?.message}>
          {(a) => <Input type="email" autoComplete="email" autoFocus {...a} {...register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(a) => <PasswordInput autoComplete="current-password" {...a} {...register('password')} />}
        </Field>
        <Button type="submit" loading={isSubmitting} disabled={!isValid}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/api/client';

/** Copies per-field messages from a 422 response onto the form; returns true if any field was set. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>, known: string[]): boolean {
  if (!(err instanceof ApiError) || !err.fields) return false;
  let any = false;
  for (const [field, message] of Object.entries(err.fields)) {
    if (known.includes(field)) {
      setError(field as Path<T>, { type: 'server', message });
      any = true;
    }
  }
  return any;
}

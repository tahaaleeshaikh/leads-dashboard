import { zodResolver } from '@hookform/resolvers/zod';
import { AtSign, ExternalLink, MessageCircle, Plus, Star, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/primitives';
import { useDeleteLead, useUpdateLead } from '@/hooks/useLeads';
import { useFindContacts } from '@/hooks/useOutreach';
import { LEAD_STATUSES } from '@/lib/constants';
import { applyServerErrors } from '@/lib/forms';
import { hostname } from '@/lib/format';
import { toast } from 'sonner';
import type { Lead, LeadStatus } from '@/types';

const contactSchema = z.object({
  email: z.union([z.email('Enter a valid email address'), z.literal('')]),
  phone: z.string().trim().max(40, 'Use at most 40 characters'),
  dealValue: z
    .string()
    .trim()
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0), 'Enter an amount of 0 or more'),
});
type ContactValues = z.infer<typeof contactSchema>;

const notesSchema = z.object({ notes: z.string().max(5000, 'Notes can be up to 5000 characters') });
type NotesValues = z.infer<typeof notesSchema>;

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm">{children}</dd>
    </div>
  );
}

export function OverviewTab({ lead }: { lead: Lead }) {
  const update = useUpdateLead(lead.id);
  const del = useDeleteLead();
  const find = useFindContacts(lead.id);
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tag, setTag] = useState('');

  const contact = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: 'onChange',
    defaultValues: { email: lead.email, phone: lead.phone, dealValue: lead.dealValue ? String(lead.dealValue) : '' },
  });
  const notes = useForm<NotesValues>({ resolver: zodResolver(notesSchema), mode: 'onChange', defaultValues: { notes: lead.notes } });

  // What the server currently has. "Changed" is decided by comparing the typed values with these,
  // which is deterministic (it does not depend on react-hook-form's dirty tracking timing).
  const serverContact = { email: lead.email, phone: lead.phone, dealValue: lead.dealValue ? String(lead.dealValue) : '' };
  const typed = contact.watch();
  const typedNotes = notes.watch('notes');
  const contactChanged = typed.email !== serverContact.email || typed.phone !== serverContact.phone || typed.dealValue !== serverContact.dealValue;
  const notesChanged = typedNotes !== lead.notes;

  // Sync with the server, but never throw away what the user is typing: only overwrite a form that still shows the previous server values.
  const previous = useRef({ contact: serverContact, notes: lead.notes });
  useEffect(() => {
    const prev = previous.current;
    const cur = contact.getValues();
    if (cur.email === prev.contact.email && cur.phone === prev.contact.phone && cur.dealValue === prev.contact.dealValue) contact.reset(serverContact);
    if (notes.getValues('notes') === prev.notes) notes.reset({ notes: lead.notes });
    previous.current = { contact: serverContact, notes: lead.notes };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead.email, lead.phone, lead.dealValue, lead.notes]);

  const saveContact = contact.handleSubmit(async (v) => {
    try {
      await update.mutateAsync({ email: v.email, phone: v.phone, dealValue: v.dealValue === '' ? 0 : Number(v.dealValue) });
      toast.success('Contact details saved');
    } catch (err) {
      if (!applyServerErrors(err, contact.setError, ['email', 'phone', 'dealValue'])) toast.error(errorMessage(err));
    }
  });
  const saveNotes = notes.handleSubmit(async (v) => {
    try {
      await update.mutateAsync({ notes: v.notes });
      toast.success('Notes saved');
    } catch {
      /* the mutation already showed an error toast */
    }
  });

  const addTag = () => {
    const t = tag.trim();
    if (!t || lead.tags.includes(t) || lead.tags.length >= 20) return setTag('');
    update.mutate({ tags: [...lead.tags, t] });
    setTag('');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Business</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="flex flex-col gap-3">
            <InfoRow label="Website">
              <a href={lead.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                {hostname(lead.websiteUrl)}
                <ExternalLink className="size-3" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </InfoRow>
            <InfoRow label="Address">{lead.address || <span className="text-muted-foreground">—</span>}</InfoRow>
            <InfoRow label="Location">{[lead.city, lead.country].filter(Boolean).join(', ') || <span className="text-muted-foreground">—</span>}</InfoRow>
            <InfoRow label="Niche">{lead.niche || <span className="text-muted-foreground">—</span>}</InfoRow>
            <InfoRow label="Google rating">
              {lead.rating === undefined ? (
                <span className="text-muted-foreground">No rating</span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-3 fill-warning text-warning" aria-hidden />
                  {lead.rating.toFixed(1)}
                  {lead.ratingCount !== undefined && <span className="text-muted-foreground">({lead.ratingCount} reviews)</span>}
                </span>
              )}
            </InfoRow>
          </dl>
          <div className="flex flex-wrap gap-2">
            <a href={lead.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-md border bg-surface px-4 text-sm font-medium hover:bg-muted sm:h-9">
              <ExternalLink className="size-4" aria-hidden />
              Visit site
            </a>
            {lead.whatsappUrl && (
              <a href={lead.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-md border bg-surface px-4 text-sm font-medium hover:bg-muted sm:h-9">
                <MessageCircle className="size-4" aria-hidden />
                WhatsApp
              </a>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pipeline</CardTitle>
          <CardDescription>Move the lead through your sales process.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label="Status">
            {(a) => (
              <Select {...a} value={lead.status} onChange={(e) => update.mutate({ status: e.target.value as LeadStatus })}>
                {LEAD_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Tags</span>
            <ul className="flex flex-wrap gap-2" aria-label="Tags">
              {lead.tags.length === 0 && <li className="text-sm text-muted-foreground">No tags yet.</li>}
              {lead.tags.map((t) => (
                <li key={t} className="inline-flex items-center gap-1 rounded-full border bg-muted py-1 pl-3 pr-1 text-xs">
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => update.mutate({ tags: lead.tags.filter((x) => x !== t) })} className="flex size-6 items-center justify-center rounded-full hover:bg-border">
                    <X className="size-3" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addTag();
              }}
            >
              <Input aria-label="New tag" placeholder="Add a tag" maxLength={60} value={tag} onChange={(e) => setTag(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={!tag.trim()}>
                <Plus className="size-4" aria-hidden />
                Add
              </Button>
            </form>
          </div>

          <form onSubmit={saveContact} noValidate className="flex flex-col gap-4 border-t pt-4">
            <div className="flex flex-col gap-2 rounded-md bg-muted p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  {lead.email ? (
                    <>
                      {lead.email} <span className="font-normal text-muted-foreground">({lead.emailSource || 'manual'})</span>
                    </>
                  ) : (
                    'No email address yet'
                  )}
                </span>
                <Button type="button" size="sm" variant="secondary" onClick={() => find.mutate()} loading={find.isPending}>
                  <AtSign className="size-4" aria-hidden />
                  Find email
                </Button>
              </div>
              {(lead.emailCandidates?.length ?? 0) > 0 && (
                <ul className="flex flex-col gap-1">
                  {lead.emailCandidates!.map((c) => (
                    <li key={c.email} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="break-all">
                        {c.email}{' '}
                        <span className="text-xs text-muted-foreground">
                          {c.kind === 'verified' ? 'verified' : c.kind === 'found' ? 'found on site' : 'guess, not confirmed'}: {c.source}
                        </span>
                      </span>
                      {c.email !== lead.email && (
                        <Button type="button" size="sm" variant="ghost" onClick={() => update.mutate({ email: c.email })}>
                          Use this
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted-foreground">We read the home, contact and about pages. Guessed addresses (info@, contact@) are only offered when nothing was found.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" error={contact.formState.errors.email?.message}>
                {(a) => <Input type="email" {...a} {...contact.register('email')} />}
              </Field>
              <Field label="Phone" error={contact.formState.errors.phone?.message}>
                {(a) => <Input type="tel" {...a} {...contact.register('phone')} />}
              </Field>
            </div>
            <Field label="Deal value (USD)" error={contact.formState.errors.dealValue?.message}>
              {(a) => <Input inputMode="decimal" {...a} {...contact.register('dealValue')} />}
            </Field>
            <div>
              <Button type="submit" loading={update.isPending && contact.formState.isSubmitting} disabled={!contactChanged || !contact.formState.isValid}>
                Save details
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveNotes} noValidate className="flex flex-col gap-3">
            <Field label="Private notes" error={notes.formState.errors.notes?.message}>
              {(a) => <Textarea rows={5} placeholder="Calls, contact person, ideas..." {...a} {...notes.register('notes')} />}
            </Field>
            <div>
              <Button type="submit" loading={update.isPending && notes.formState.isSubmitting} disabled={!notesChanged || !notes.formState.isValid}>
                Save notes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-critical/30 lg:col-span-2">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium">Delete this lead</p>
            <p className="text-sm text-muted-foreground">Removes the lead with its audits, screenshots and activity.</p>
          </div>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-4" aria-hidden />
            Delete lead
          </Button>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${lead.businessName}?`}
        description="This also deletes its audits, screenshots and activity. This cannot be undone."
        confirmLabel="Delete lead"
        loading={del.isPending}
        onConfirm={() => del.mutate(lead.id, { onSuccess: () => navigate('/leads', { replace: true }) })}
      />
    </div>
  );
}

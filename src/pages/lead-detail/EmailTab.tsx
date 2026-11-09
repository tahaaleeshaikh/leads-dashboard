import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, FileText, Mail, Send, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import { useAuditDetail, useLeadAudits } from '@/hooks/useAudits';
import { useCreateDraft, useEmailActions, useLeadEmails, useLeadReports, usePreflight } from '@/hooks/useOutreach';
import { useSettings } from '@/hooks/useSettings';
import { useAuth } from '@/hooks/useAuth';
import { dateTime } from '@/lib/format';
import type { Email, Language, Lead, Tone } from '@/types';

const schema = z.object({
  to: z.union([z.email('Enter a valid email address'), z.literal('')]),
  subject: z.string().trim().min(1, 'Enter a subject').max(150, 'Use at most 150 characters'),
  body: z.string().trim().min(20, 'The message is too short').max(5000),
});
type Values = z.infer<typeof schema>;

const wordCount = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

const TONES: { value: Tone; label: string }[] = [
  { value: 'friendly', label: 'Friendly' },
  { value: 'professional', label: 'Professional' },
  { value: 'short', label: 'Short' },
];
const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'english', label: 'English' },
  { value: 'urdu', label: 'Urdu' },
  { value: 'roman_urdu', label: 'Roman Urdu' },
];

function Editor({ lead, email }: { lead: Lead; email: Email }) {
  const actions = useEmailActions(lead.id);
  const reports = useLeadReports(lead.id);
  const { user } = useAuth();
  const settings = useSettings();
  const [testTo, setTestTo] = useState(user?.email ?? '');
  const [confirmSend, setConfirmSend] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const locked = email.status === 'sent' || email.status === 'sending';
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onChange', defaultValues: { to: email.to, subject: email.subject, body: email.body } });
  useEffect(() => {
    form.reset({ to: email.to, subject: email.subject, body: email.body });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email.id, email.to, email.subject, email.body]);

  const version = `${email.status}-${email.to}-${email.reportId ?? ''}`;
  const pre = usePreflight(locked ? undefined : email.id, version);
  const words = wordCount(form.watch('body'));
  const dirty = form.formState.isDirty;
  const canSend = settings.data?.capabilities.email !== false;
  const candidates = lead.emailCandidates ?? [];

  const save = form.handleSubmit(async (v) => {
    await actions.save.mutateAsync({ id: email.id, patch: v });
    form.reset(v);
  });

  const approved = email.status === 'approved';
  const autoApprove = settings.data?.autoApprove;

  return (
    <div className="flex flex-col gap-4">
      {email.status === 'sent' && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-soft p-3 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          Sent to {email.to} on {dateTime(email.sentAt)}
        </p>
      )}
      {email.status === 'failed' && email.error && (
        <p role="alert" className="rounded-lg border border-critical/30 bg-critical-soft p-3 text-sm text-critical">
          Sending failed: {email.error}
        </p>
      )}

      <form onSubmit={save} noValidate className="flex flex-col gap-4">
        <Field label="To" error={form.formState.errors.to?.message}>
          {(a) => (
            <>
              <Input type="email" list={`cands-${email.id}`} disabled={locked} {...a} {...form.register('to')} />
              <datalist id={`cands-${email.id}`}>
                {candidates.map((c) => (
                  <option key={c.email} value={c.email} label={`${c.kind}, ${c.source}`} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Subject" error={form.formState.errors.subject?.message}>
          {(a) => <Input disabled={locked} {...a} {...form.register('subject')} />}
        </Field>
        <Field label="Message" error={form.formState.errors.body?.message} hint={`${words} words. Keep it under 150. Your address and an unsubscribe link are added automatically.`}>
          {(a) => <Textarea rows={12} disabled={locked} {...a} {...form.register('body')} />}
        </Field>

        <Field label="Attached PDF report">
          {(a) => (
            <Select
              {...a}
              disabled={locked || reports.isPending}
              value={email.reportId ?? ''}
              onChange={(e) => actions.save.mutate({ id: email.id, patch: { reportId: e.target.value || null } })}
            >
              <option value="">No attachment</option>
              {reports.data?.map((r) => (
                <option key={r.id} value={r.id}>
                  Report from {dateTime(r.createdAt)} ({r.issueCount} issues)
                </option>
              ))}
            </Select>
          )}
        </Field>

        {!locked && dirty && (
          <div>
            <Button type="submit" variant="secondary" loading={actions.save.isPending} disabled={!form.formState.isValid}>
              Save changes
            </Button>
          </div>
        )}
      </form>

      {!locked && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-4">
            <h3 className="text-base font-semibold">Before sending</h3>
            {pre.isPending ? (
              <Skeleton className="h-10" />
            ) : pre.isError ? (
              <p className="text-sm text-muted-foreground">Could not check this email.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {pre.data.problems.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-critical">
                    <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />
                    {p}
                  </li>
                ))}
                {pre.data.warnings.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-warning">
                    <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />
                    {p}
                  </li>
                ))}
                {pre.data.ok && pre.data.warnings.length === 0 && (
                  <li className="flex items-center gap-2 text-success">
                    <CheckCircle2 className="size-4" aria-hidden />
                    Ready to send.
                  </li>
                )}
              </ul>
            )}
            {pre.data?.problems.some((p) => p.includes('Settings')) && (
              <Link to="/settings" className="text-sm underline underline-offset-4">
                Open settings
              </Link>
            )}

            <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-end">
              <Field label="Send a test to" className="sm:flex-1">
                {(a) => <Input type="email" {...a} value={testTo} onChange={(e) => setTestTo(e.target.value)} />}
              </Field>
              <Button variant="secondary" onClick={() => actions.test.mutate({ id: email.id, to: testTo })} loading={actions.test.isPending} disabled={!canSend || !testTo || dirty}>
                <Mail className="size-4" aria-hidden />
                Send test
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 border-t pt-3">
              {!approved && !autoApprove && (
                <Button onClick={() => actions.approve.mutate(email.id)} loading={actions.approve.isPending} disabled={!pre.data?.ok || dirty || !canSend}>
                  <CheckCircle2 className="size-4" aria-hidden />
                  Approve
                </Button>
              )}
              <Button onClick={() => setConfirmSend(true)} disabled={(!approved && !autoApprove) || !pre.data?.ok || dirty || !canSend}>
                <Send className="size-4" aria-hidden />
                Send now
              </Button>
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="size-4" aria-hidden />
                Delete draft
              </Button>
            </div>
            {!canSend && <p className="text-sm text-muted-foreground">Email sending is not set up on the server, so you can edit drafts but not send them.</p>}
            {!approved && !autoApprove && <p className="text-xs text-muted-foreground">Every email needs your approval before it can be sent.</p>}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={confirmSend}
        onOpenChange={setConfirmSend}
        title={`Send to ${email.to}?`}
        description="This email goes out immediately and cannot be recalled."
        confirmLabel="Send email"
        destructive={false}
        loading={actions.send.isPending}
        onConfirm={() => actions.send.mutate(email.id, { onSettled: () => setConfirmSend(false) })}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this draft?"
        description="The draft is removed. You can write a new one any time."
        confirmLabel="Delete draft"
        loading={actions.remove.isPending}
        onConfirm={() => actions.remove.mutate(email.id, { onSuccess: () => setConfirmDelete(false) })}
      />
    </div>
  );
}

export function EmailTab({ lead }: { lead: Lead }) {
  const audits = useLeadAudits(lead.id);
  const latest = audits.data?.find((a) => a.status === 'done');
  const detail = useAuditDetail(latest?.id, !!latest);
  const emails = useLeadEmails(lead.id);
  const draft = useCreateDraft(lead.id);
  const settings = useSettings();
  const [tone, setTone] = useState<Tone>('friendly');
  const [language, setLanguage] = useState<Language>('english');
  const [pickedId, setPickedId] = useState<string | null>(null);

  if (audits.isPending || emails.isPending) return <Skeleton className="h-96" />;
  if (audits.isError) return <ErrorState error={audits.error} onRetry={() => void audits.refetch()} />;
  if (emails.isError) return <ErrorState error={emails.error} onRetry={() => void emails.refetch()} />;
  if (!latest) return <EmptyState icon={Mail} title="Run an audit first" description="Emails are written from real audit results, so there must be an audit before you can write one." />;

  const aiOff = settings.data?.capabilities.ai === false;
  const current = emails.data.find((e) => e.id === pickedId) ?? emails.data[0];
  const visibleIssues = detail.data?.issues.filter((i) => !i.hidden).length ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Write with AI</CardTitle>
            <CardDescription>The AI writes a short email using only the problems found in the audit.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field label="Tone">
              {(a) => (
                <Select {...a} value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
                  {TONES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Language">
              {(a) => (
                <Select {...a} value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
                  {LANGUAGES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Button
              onClick={() => draft.mutate({ tone, language }, { onSuccess: (e) => setPickedId(e.id) })}
              loading={draft.isPending}
              disabled={aiOff || (visibleIssues === 0 && !lead.siteDown)}
            >
              <Sparkles className="size-4" aria-hidden />
              {emails.data.length ? 'Write a new draft' : 'Write email'}
            </Button>
            {aiOff && <p className="text-sm text-muted-foreground">AI writing is not set up on the server.</p>}
            {!aiOff && visibleIssues === 0 && !lead.siteDown && <p className="text-sm text-muted-foreground">There are no visible issues to write about.</p>}
            {draft.isPending && (
              <p className="text-sm text-muted-foreground" role="status">
                Writing the draft, this takes a few seconds...
              </p>
            )}
          </CardContent>
        </Card>

        {emails.data.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Emails</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              {emails.data.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setPickedId(e.id)}
                  aria-current={current?.id === e.id}
                  className={`flex min-h-11 flex-col rounded-md px-3 py-2 text-left text-sm hover:bg-muted ${current?.id === e.id ? 'bg-brand-soft' : ''}`}
                >
                  <span className="truncate font-medium">{e.subject || '(no subject)'}</span>
                  <span className="text-xs text-muted-foreground">
                    {e.status === 'sent' ? `Sent ${dateTime(e.sentAt)}` : e.status === 'approved' ? 'Approved, not sent' : e.status === 'failed' ? 'Failed' : 'Draft'}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <div>
        {current ? (
          <Editor key={current.id} lead={lead} email={current} />
        ) : (
          <EmptyState icon={FileText} title="No email yet" description="Pick a tone and language, then let the AI write the first draft. You can edit everything before sending." />
        )}
      </div>
    </div>
  );
}

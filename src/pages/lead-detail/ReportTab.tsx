import { Download, ExternalLink, FileText, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { API_URL } from '@/api/client';
import { reportUrl } from '@/api/outreach';
import { SeverityBadge } from '@/components/shared/badges';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Skeleton } from '@/components/ui/primitives';
import { useAuditDetail, useLeadAudits } from '@/hooks/useAudits';
import { useCreateReport, useDeleteReport, useLeadReports } from '@/hooks/useOutreach';
import { dateTime, plural } from '@/lib/format';
import type { Lead } from '@/types';

function size(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export function ReportTab({ lead }: { lead: Lead }) {
  const audits = useLeadAudits(lead.id);
  const latest = audits.data?.find((a) => a.status === 'done');
  const detail = useAuditDetail(latest?.id, !!latest);
  const reports = useLeadReports(lead.id);
  const create = useCreateReport(lead.id);
  const remove = useDeleteReport(lead.id);
  const [note, setNote] = useState('');
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const issues = useMemo(() => (detail.data?.issues ?? []).filter((i) => !i.hidden), [detail.data]);
  const chosen = issues.filter((i) => !excluded.has(i.id));
  const shown = previewId ?? reports.data?.[0]?.id;

  if (audits.isPending || reports.isPending || (latest && detail.isPending)) return <Skeleton className="h-96" />;
  if (audits.isError) return <ErrorState error={audits.error} onRetry={() => void audits.refetch()} />;
  if (reports.isError) return <ErrorState error={reports.error} onRetry={() => void reports.refetch()} />;
  if (!latest) return <EmptyState icon={FileText} title="No report yet" description="A report is built from audit results. Run an audit first." />;

  const toggle = (id: string, on: boolean) =>
    setExcluded((cur) => {
      const next = new Set(cur);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Build a report</CardTitle>
            <CardDescription>Choose what goes into the PDF. Hidden issues are never included.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {issues.length === 0 ? (
              <p className="text-sm text-muted-foreground">There are no issues to include. The report will say no problems were found.</p>
            ) : (
              <fieldset className="flex max-h-72 flex-col gap-1 overflow-auto">
                <legend className="mb-2 text-sm font-medium">
                  Issues to include ({chosen.length} of {issues.length})
                </legend>
                {issues.map((i) => (
                  <div key={i.id} className="flex shrink-0 items-start gap-3 py-2">
                    <Checkbox id={`inc-${i.id}`} className="mt-1" checked={!excluded.has(i.id)} onCheckedChange={(v) => toggle(i.id, v === true)} />
                    <label htmlFor={`inc-${i.id}`} className="flex min-w-0 flex-1 flex-col items-start gap-1 text-sm">
                      <SeverityBadge severity={i.severity} />
                      <span>{i.title}</span>
                    </label>
                  </div>
                ))}
              </fieldset>
            )}
            <Field label="Personal note (optional)" hint="Shown on the first page, for example a short greeting.">
              {(a) => <Textarea rows={3} maxLength={1000} {...a} value={note} onChange={(e) => setNote(e.target.value)} />}
            </Field>
            <Button
              onClick={() =>
                create.mutate(
                  { issueIds: excluded.size ? chosen.map((i) => i.id) : undefined, note: note.trim() || undefined },
                  { onSuccess: (r) => setPreviewId(r.id) },
                )
              }
              loading={create.isPending}
              disabled={issues.length > 0 && chosen.length === 0}
            >
              <FileText className="size-4" aria-hidden />
              {reports.data.length ? 'Regenerate PDF' : 'Generate PDF'}
            </Button>
          </CardContent>
        </Card>

        {reports.data.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Created reports</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {reports.data.map((r) => (
                <div key={r.id} className="flex flex-col gap-2 rounded-md border p-3">
                  <button type="button" className="text-left text-sm font-medium underline-offset-4 hover:underline" onClick={() => setPreviewId(r.id)}>
                    {dateTime(r.createdAt)}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {plural(r.issueCount, 'issue')} · {size(r.sizeBytes)}
                    {r.healthScore !== undefined && ` · score ${r.healthScore}`}
                  </p>
                  <div className="flex gap-2">
                    <a href={reportUrl(r.id, API_URL)} className="inline-flex h-11 items-center gap-1 rounded-md border px-3 text-sm hover:bg-muted sm:h-8" download>
                      <Download className="size-4" aria-hidden />
                      Download
                    </a>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteId(r.id)} aria-label={`Delete report from ${dateTime(r.createdAt)}`}>
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <div className="min-h-96">
        {shown ? (
          <div className="flex h-full flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Preview</h2>
              <a href={reportUrl(shown, API_URL, true)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm underline-offset-4 hover:underline sm:min-h-8">
                Open in new tab
                <ExternalLink className="size-3" aria-hidden />
              </a>
            </div>
            <iframe title="PDF report preview" src={reportUrl(shown, API_URL, true)} className="h-[70dvh] min-h-96 w-full rounded-lg border bg-surface" />
          </div>
        ) : (
          <EmptyState icon={FileText} title="Preview appears here" description="Generate the PDF to see exactly what the business owner will receive." />
        )}
      </div>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete this report?"
        description="The PDF file is removed. Emails that already sent it are not affected."
        confirmLabel="Delete report"
        loading={remove.isPending}
        onConfirm={() =>
          deleteId &&
          remove.mutate(deleteId, {
            onSuccess: () => {
              if (previewId === deleteId) setPreviewId(null);
              setDeleteId(null);
            },
          })
        }
      />
    </div>
  );
}

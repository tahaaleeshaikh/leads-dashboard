import { CheckCircle2, Globe2, Play, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AiPanel } from '@/components/audit/AiPanel';
import { IssueCard } from '@/components/audit/IssueCard';
import { AuditStatusBadge, SeverityBadge } from '@/components/shared/badges';
import { ScoreBar, ScoreGauge } from '@/components/shared/score-gauge';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Field, Select } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { useAuditDetail, useLeadAudits, usePatchIssue } from '@/hooks/useAudits';
import { useStartAudit } from '@/hooks/useLeads';
import { CATEGORY_LABEL, SEVERITY_LABEL } from '@/lib/constants';
import { dateTime, plural } from '@/lib/format';
import type { IssueCategory, Lead, Severity } from '@/types';

const SEVERITIES: Severity[] = ['critical', 'warning', 'info'];
const CATEGORY_ORDER: IssueCategory[] = ['availability', 'performance', 'mobile', 'functionality', 'seo', 'accessibility', 'security', 'branding', 'email_dns', 'technology'];

export function AuditTab({ lead }: { lead: Lead }) {
  const audits = useLeadAudits(lead.id);
  const start = useStartAudit();
  const [pickedId, setPickedId] = useState<string | null>(null);

  const active = audits.data?.find((a) => a.status === 'queued' || a.status === 'running');
  const finished = audits.data?.filter((a) => a.status === 'done') ?? [];
  const latestFailed = audits.data?.[0]?.status === 'failed' ? audits.data[0] : undefined;
  const shownId = pickedId ?? finished[0]?.id;

  if (audits.isPending) return <Skeleton className="h-64" />;
  if (audits.isError) return <ErrorState error={audits.error} title="Could not load audits" onRetry={() => void audits.refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      {active && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <AuditStatusBadge status={active.status} />
              <span className="text-sm text-muted-foreground">{Math.round(active.progress)}%</span>
            </div>
            <ProgressBar value={active.progress} label="Audit progress" />
            <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
              {active.step}
            </p>
          </CardContent>
        </Card>
      )}

      {latestFailed && !active && (
        <ErrorState title="The last audit failed" message={latestFailed.error ?? 'It failed unexpectedly.'} onRetry={() => start.mutate(lead.id)} />
      )}

      {!shownId && !active ? (
        <EmptyState
          icon={ShieldCheck}
          title="Not audited yet"
          description="Run an audit to check speed, mobile, SEO, security and broken links. Every problem is listed with evidence."
          action={
            <Button onClick={() => start.mutate(lead.id)} loading={start.isPending}>
              <Play className="size-4" aria-hidden />
              Run audit
            </Button>
          }
        />
      ) : shownId ? (
        <AuditResult
          lead={lead}
          auditId={shownId}
          history={finished}
          onPick={setPickedId}
          onRerun={() => start.mutate(lead.id)}
          rerunning={start.isPending || !!active}
        />
      ) : null}
    </div>
  );
}

function AuditResult({
  lead,
  auditId,
  history,
  onPick,
  onRerun,
  rerunning,
}: {
  lead: Lead;
  auditId: string;
  history: { id: string; createdAt: string; finishedAt?: string }[];
  onPick: (id: string) => void;
  onRerun: () => void;
  rerunning: boolean;
}) {
  const detail = useAuditDetail(auditId);
  const patch = usePatchIssue(auditId, lead.id);
  const [severity, setSeverity] = useState<'all' | Severity>('all');
  const [category, setCategory] = useState<'all' | IssueCategory>('all');
  const [showHidden, setShowHidden] = useState(false);

  const issues = detail.data?.issues ?? [];
  const visible = useMemo(
    () =>
      issues
        .filter((i) => (showHidden || !i.hidden) && (severity === 'all' || i.severity === severity) && (category === 'all' || i.category === category))
        .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)),
    [issues, severity, category, showHidden],
  );
  const hiddenCount = issues.filter((i) => i.hidden).length;
  const presentCategories = useMemo(() => CATEGORY_ORDER.filter((c) => issues.some((i) => i.category === c)), [issues]);

  if (detail.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-48" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  }
  if (detail.isError) return <ErrorState error={detail.error} title="Could not load this audit" onRetry={() => void detail.refetch()} />;

  const { audit, stats } = detail.data;
  const scoreEntries = CATEGORY_ORDER.map((c) => [c, audit.scores?.[c]] as const).filter(([, s]) => s !== undefined);
  const skipped = audit.checks.filter((c) => c.status === 'skipped');

  return (
    <>
      {audit.siteDown && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-critical/30 bg-critical-soft p-4">
          <Globe2 className="mt-1 size-5 shrink-0 text-critical" aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">This website is down</p>
            <p className="text-sm text-muted-foreground">The site could not be opened, so the rest of the audit was skipped. A broken website is a strong reason for the owner to talk to you.</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6">
            <ScoreGauge score={audit.healthScore} label="Health score" size={128} />
            <div className="text-center">
              <p className="font-semibold">Health score</p>
              <p className="text-xs text-muted-foreground">Audited {dateTime(audit.finishedAt)}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={onRerun} disabled={rerunning}>
              <Play className="size-4" aria-hidden />
              Run again
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category scores</CardTitle>
            <CardDescription>
              {plural(stats.checksRun, 'check')} run: {stats.checksPassed} passed, {stats.checksFailed} found problems
              {stats.checksSkipped > 0 && `. ${stats.checksSkipped} could not run (not counted as problems).`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {scoreEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No category could be scored.</p>
            ) : (
              scoreEntries.map(([c, s]) => <ScoreBar key={c} label={CATEGORY_LABEL[c]} score={s} />)
            )}
          </CardContent>
        </Card>
      </div>

      {history.length > 1 && (
        <Field label="Audit run" className="sm:w-64">
          {(a) => (
            <Select {...a} value={auditId} onChange={(e) => onPick(e.target.value)}>
              {history.map((h) => (
                <option key={h.id} value={h.id}>
                  {dateTime(h.finishedAt ?? h.createdAt)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}

      <AiPanel audit={audit} issues={issues.filter((i) => !i.hidden)} />

      <section aria-label="Issues" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <h2 className="mr-auto text-xl font-semibold">{plural(issues.length - hiddenCount, 'issue')} found</h2>
          <Field label="Severity" className="w-full sm:w-40">
            {(a) => (
              <Select {...a} value={severity} onChange={(e) => setSeverity(e.target.value as 'all' | Severity)}>
                <option value="all">All severities</option>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {SEVERITY_LABEL[s]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Category" className="w-full sm:w-44">
            {(a) => (
              <Select {...a} value={category} onChange={(e) => setCategory(e.target.value as 'all' | IssueCategory)}>
                <option value="all">All categories</option>
                {presentCategories.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {hiddenCount > 0 && (
            <div className="flex min-h-11 items-center gap-2">
              <Checkbox id="show-hidden" checked={showHidden} onCheckedChange={(v) => setShowHidden(v === true)} />
              <label htmlFor="show-hidden" className="text-sm">
                Show {hiddenCount} hidden
              </label>
            </div>
          )}
        </div>

        {issues.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No problems found" description="All the checks that could run passed. Great site." />
        ) : visible.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No issues match these filters" description="Change the severity or category filter to see more." />
        ) : (
          SEVERITIES.map((sev) => {
            const group = visible.filter((i) => i.severity === sev);
            if (group.length === 0) return null;
            return (
              <div key={sev} className="flex flex-col gap-3">
                <h3 className="flex items-center gap-2 text-base font-semibold">
                  <SeverityBadge severity={sev} />
                  <span className="text-muted-foreground">{group.length}</span>
                </h3>
                {group.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    saving={patch.isPending}
                    screenshotHref={`/leads/${lead.id}?tab=screenshots`}
                    onToggleHidden={(hidden) => patch.mutate({ id: issue.id, patch: { hidden } })}
                    onEdit={(text) => patch.mutateAsync({ id: issue.id, patch: { editedText: text } }).then(() => undefined)}
                  />
                ))}
              </div>
            );
          })
        )}
      </section>

      <Card>
        <CardContent className="p-4">
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-medium sm:min-h-8">All {audit.checks.length} checks</summary>
            <ul className="mt-3 flex flex-col divide-y text-sm">
              {audit.checks.map((c) => (
                <li key={c.checkId} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-baseline sm:justify-between">
                  <span className="break-all font-mono text-xs">{c.checkId}</span>
                  <span className={c.status === 'passed' ? 'text-success' : c.status === 'failed' ? 'text-critical' : 'text-muted-foreground'}>
                    {c.status === 'passed' ? 'Passed' : c.status === 'failed' ? 'Problem found' : `Skipped: ${c.reason ?? 'could not run'}`}
                  </span>
                </li>
              ))}
            </ul>
            {skipped.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Skipped checks are never reported as problems. They did not run, for the reason shown.</p>}
          </details>
        </CardContent>
      </Card>
    </>
  );
}

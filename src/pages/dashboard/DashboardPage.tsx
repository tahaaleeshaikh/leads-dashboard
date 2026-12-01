import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, CheckCircle2, Gauge, Globe2, Loader2, Plus, Radar, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardApi } from '@/api/settings';
import { AddLeadDialog } from '@/components/leads/AddLeadDialog';
import { SeverityBadge } from '@/components/shared/badges';
import { EmptyState, ErrorState, PageHeader } from '@/components/shared/states';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import { useRetryAudit } from '@/hooks/useAudits';
import { CATEGORY_LABEL } from '@/lib/constants';
import { number, plural, shortDate, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DashboardOverview } from '@/types';

type Preset = '7' | '30' | 'custom';

function KpiCard({ label, value, icon: Icon, hint, tone }: { label: string; value: string; icon: typeof Users; hint?: string; tone?: 'critical' }) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={cn('text-2xl font-semibold', tone === 'critical' && 'text-critical')}>{value}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
      </CardContent>
    </Card>
  );
}

function Overview({ data }: { data: DashboardOverview }) {
  const retry = useRetryAudit();
  const { kpis, leadsPerDay, topIssues, needsAttention } = data;
  const maxIssue = Math.max(1, ...topIssues.map((t) => t.leads));
  const totalLeads = leadsPerDay.reduce((s, d) => s + d.count, 0);

  return (
    <>
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <KpiCard label="Leads found" value={number(kpis.leadsFound)} icon={Users} hint="In the selected period" />
        <KpiCard label="Audits completed" value={number(kpis.auditsCompleted)} icon={CheckCircle2} />
        <KpiCard label="Average health score" value={kpis.avgHealthScore === null ? '—' : `${kpis.avgHealthScore}/100`} icon={Gauge} hint="Across audited leads" />
        <KpiCard label="Audits in progress" value={number(kpis.auditsActive)} icon={Loader2} hint="Queued or scanning now" />
        <KpiCard label="Failed audits" value={number(kpis.auditsFailed)} icon={AlertTriangle} tone={kpis.auditsFailed > 0 ? 'critical' : undefined} />
        <KpiCard label="Websites down" value={number(kpis.siteDownLeads)} icon={Globe2} hint="Unreachable sites are strong leads" />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Leads per day</CardTitle>
            <CardDescription>{plural(totalLeads, 'lead')} added in this period</CardDescription>
          </CardHeader>
          <CardContent>
            {totalLeads === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No leads were added in this period.</p>
            ) : (
              <div className="h-56" role="img" aria-label={`Bar chart of leads added per day. Total ${totalLeads}.`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leadsPerDay} margin={{ left: -16, right: 4, top: 4 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)' }}
                      contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--foreground)' }}
                      labelFormatter={(v) => shortDate(String(v))}
                      formatter={(v) => [String(v), 'Leads']}
                    />
                    <Bar dataKey="count" fill="var(--brand-mark)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top issue types</CardTitle>
            <CardDescription>Most common problems across your leads (latest audit each)</CardDescription>
          </CardHeader>
          <CardContent>
            {topIssues.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Audit some leads to see the most common problems.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {topIssues.map((t) => (
                  <li key={t.checkId} className="flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm">{t.title.replace(/\s*\(.*?\)\s*$/, '')}</span>
                      <span className="shrink-0 text-sm font-medium">{plural(t.leads, 'lead')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={t.severity} />
                      <span className="text-xs text-muted-foreground">{CATEGORY_LABEL[t.category]}</span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <div className="h-full rounded-full bg-brand-mark" style={{ width: `${(t.leads / maxIssue) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Needs attention</CardTitle>
          <CardDescription>Things that need a look from you</CardDescription>
        </CardHeader>
        <CardContent>
          {needsAttention.failedAudits.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" aria-hidden />
              All clear. No failed audits.
            </p>
          ) : (
            <ul className="flex flex-col divide-y">
              {needsAttention.failedAudits.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1">
                    <Link to={`/leads/${a.leadId}`} className="font-medium underline-offset-4 hover:underline">
                      {a.businessName}
                    </Link>
                    <span className="text-sm text-muted-foreground">
                      Audit failed {timeAgo(a.finishedAt)}: {a.error ?? 'unknown reason'}
                    </span>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => retry.mutate(a.id)} loading={retry.isPending && retry.variables === a.id}>
                    Retry audit
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [preset, setPreset] = useState<Preset>('30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const customReady = preset === 'custom' && !!from && !!to && from <= to;
  const range = preset === 'custom' ? { from, to } : { days: Number(preset) };

  const q = useQuery({
    queryKey: ['dashboard', range],
    queryFn: () => dashboardApi.overview(range),
    enabled: preset !== 'custom' || customReady,
  });

  const noData = q.data && q.data.kpis.leadsFound === 0 && q.data.kpis.auditsCompleted === 0 && q.data.kpis.auditsActive === 0 && q.data.kpis.siteDownLeads === 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="How your lead generation is going."
        actions={
          <>
            <AddLeadDialog
              trigger={
                <Button variant="secondary">
                  <Plus className="size-4" aria-hidden />
                  Add lead
                </Button>
              }
            />
            <Link to="/finder" className={buttonVariants()}>
              <Radar className="size-4" aria-hidden />
              New search
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-end gap-4">
        <Field label="Date range" className="w-full sm:w-48">
          {(a) => (
            <Select {...a} value={preset} onChange={(e) => setPreset(e.target.value as Preset)}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="custom">Custom range</option>
            </Select>
          )}
        </Field>
        {preset === 'custom' && (
          <>
            <Field label="From" className="w-full sm:w-44">
              {(a) => <Input type="date" max={to || undefined} {...a} value={from} onChange={(e) => setFrom(e.target.value)} />}
            </Field>
            <Field label="To" className="w-full sm:w-44" error={from && to && from > to ? 'The start date must be before the end date' : undefined}>
              {(a) => <Input type="date" min={from || undefined} {...a} value={to} onChange={(e) => setTo(e.target.value)} />}
            </Field>
          </>
        )}
      </div>

      {preset === 'custom' && !customReady ? (
        <EmptyState icon={Activity} title="Pick a date range" description="Choose a start and end date to see numbers for that period." />
      ) : q.isPending ? (
        <OverviewSkeleton />
      ) : q.isError ? (
        <ErrorState error={q.error} title="Could not load the dashboard" onRetry={() => void q.refetch()} />
      ) : noData ? (
        <EmptyState
          icon={Radar}
          title="No data yet"
          description="Run your first search to find businesses with websites, then audit them to see problems you can fix for them."
          action={
            <Link to="/finder" className={buttonVariants()}>
              Find leads
            </Link>
          }
        />
      ) : (
        <Overview data={q.data} />
      )}
    </>
  );
}

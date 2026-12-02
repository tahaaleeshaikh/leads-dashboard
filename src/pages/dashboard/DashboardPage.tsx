import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, CheckCircle2, Gauge, Globe2, Loader2, Mail, MessageSquareReply, Plus, Radar, Send, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '@/api/settings';
import { AddLeadDialog } from '@/components/leads/AddLeadDialog';
import { SeverityBadge } from '@/components/shared/badges';
import { EmptyState, ErrorState, PageHeader } from '@/components/shared/states';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import { useRetryAudit } from '@/hooks/useAudits';
import { CATEGORY_LABEL, LEAD_STATUSES, SITE_TYPES } from '@/lib/constants';
import { number, plural, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DashboardOverview } from '@/types';
import { ActivityChart, BarList, HealthMix, pct, ScoreText } from './charts';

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

function Section({ title, description, className, children }: { title: string; description?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}

const STATUS_LABEL = Object.fromEntries(LEAD_STATUSES.map((s) => [s.value, s.label]));
const SITE_TYPE_LABEL: Record<string, string> = { ...Object.fromEntries(SITE_TYPES.map((t) => [t.value, t.label])), '': 'Not checked yet' };

function Overview({ data }: { data: DashboardOverview }) {
  const retry = useRetryAudit();
  const { kpis, topIssues, needsAttention, pipeline, health, categoryScores, siteTypes, reach, topNiches, topCities, outreach } = data;
  const maxIssue = Math.max(1, ...topIssues.map((t) => t.leads));
  const audited = health.poor + health.fair + health.good;
  const replyRate = pct(outreach.replied, outreach.contacted);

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

      <div className="grid gap-6 lg:grid-cols-5">
        <Section title="Activity" description="What happened each day in the selected period" className="lg:col-span-3">
          <ActivityChart data={{ leads: data.leadsPerDay, audits: data.auditsPerDay, emails: data.emailsPerDay }} />
        </Section>
        <Section title="Website health" description={audited ? `${plural(audited, 'audited lead')}, by latest health score` : 'All your leads'} className="lg:col-span-2">
          {audited === 0 ? (
            <Empty>Audit some leads to see how healthy their websites are.</Empty>
          ) : (
            <div className="flex flex-col gap-5">
              <HealthMix {...health} />
              <p className="text-sm text-muted-foreground">
                {health.poor + health.fair > 0 ? (
                  <>
                    <span className="font-medium text-foreground">{pct(health.poor + health.fair, audited)}%</span> of audited websites have problems you can pitch to fix.
                  </>
                ) : (
                  'Every audited website scores well. Look for leads in another niche or city.'
                )}
              </p>
            </div>
          )}
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Pipeline" description={`Where your ${plural(reach.total, 'lead')} are now`}>
          {reach.total === 0 ? (
            <Empty>Save leads to see them move through your sales process.</Empty>
          ) : (
            <BarList
              label="Leads by status"
              max={Math.max(...pipeline.map((p) => p.count))}
              rows={pipeline.map((p) => ({
                key: p.status,
                label: STATUS_LABEL[p.status],
                value: p.count,
                valueText: (
                  <>
                    {number(p.count)} <span className="font-normal text-muted-foreground">· {pct(p.count, reach.total)}%</span>
                  </>
                ),
                muted: p.status === 'lost',
              }))}
            />
          )}
        </Section>

        <Section title="Outreach results" description="Emails sent in the selected period; replies across all your leads">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
            <Stat icon={Send} label="Emails sent" value={number(outreach.emailsSent)} />
            <Stat icon={Mail} label="Leads contacted" value={number(outreach.contacted)} />
            <Stat icon={MessageSquareReply} label="Reply rate" value={outreach.contacted ? `${replyRate}%` : '—'} hint={outreach.contacted ? `${plural(outreach.replied, 'lead')} replied or further` : 'No leads emailed yet'} />
            <Stat icon={Trophy} label="Won" value={number(outreach.won)} hint={outreach.wonValue > 0 ? `${money(outreach.wonValue)} in deals` : undefined} />
          </dl>
          {outreach.contacted > 0 && (
            <div className="mt-6 flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Contacted</span>
                <span>Replied</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-brand-mark" style={{ width: `${Math.max(outreach.replied ? 2 : 0, replyRate)}%` }} />
              </div>
            </div>
          )}
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Average score by area" description="Latest audit of each lead; weakest areas first">
          {categoryScores.length === 0 ? (
            <Empty>Audit some leads to see which areas are weakest.</Empty>
          ) : (
            <BarList
              label="Average score by area"
              max={100}
              rows={categoryScores.map((c) => ({
                key: c.category,
                label: CATEGORY_LABEL[c.category] ?? c.category,
                value: c.avg,
                score: c.avg,
                valueText: <ScoreText score={c.avg} />,
                hint: plural(c.leads, 'lead'),
              }))}
            />
          )}
        </Section>

        <Section title="Top issue types" description="Most common problems across your leads (latest audit each)">
          {topIssues.length === 0 ? (
            <Empty>Audit some leads to see the most common problems.</Empty>
          ) : (
            <ol className="flex flex-col gap-3">
              {topIssues.map((t) => (
                <li key={t.checkId} className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm">{t.title.replace(/\s*\(.*?\)\s*$/, '')}</span>
                    <span className="shrink-0 text-sm font-medium tabular-nums">{plural(t.leads, 'lead')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={t.severity} />
                    <span className="text-xs text-muted-foreground">{CATEGORY_LABEL[t.category]}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-brand-mark" style={{ width: `${(t.leads / maxIssue) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Ways to reach them" description={`Share of your ${plural(reach.total, 'lead')} with each contact found`}>
          {reach.total === 0 ? (
            <Empty>Contacts are found automatically when you save a lead.</Empty>
          ) : (
            <BarList
              label="Contact coverage"
              max={reach.total}
              rows={(
                [
                  ['email', 'Email address'],
                  ['phone', 'Phone number'],
                  ['whatsapp', 'WhatsApp'],
                  ['socials', 'Social profile'],
                  ['owner', 'Owner name'],
                  ['apps', 'Mobile app'],
                ] as const
              ).map(([k, label]) => ({
                key: k,
                label,
                value: reach[k],
                valueText: (
                  <>
                    {pct(reach[k], reach.total)}% <span className="font-normal text-muted-foreground">· {number(reach[k])}</span>
                  </>
                ),
              }))}
            />
          )}
        </Section>

        <Section title="Website types" description="What kind of site each lead has">
          {reach.total === 0 ? (
            <Empty>Save leads to see what kind of websites they have.</Empty>
          ) : (
            <BarList
              label="Leads by website type"
              rows={siteTypes
                .filter((t) => t.count > 0)
                .map((t) => ({ key: t.type || 'unknown', label: SITE_TYPE_LABEL[t.type], value: t.count, muted: t.type === '', valueText: `${number(t.count)} · ${pct(t.count, reach.total)}%` }))}
            />
          )}
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Top niches" description="Where most of your leads come from, with their average health">
          {topNiches.length === 0 ? <Empty>Search a niche in the Lead Finder to fill this in.</Empty> : <PlaceList rows={topNiches} label="Leads by niche" capitalize />}
        </Section>
        <Section title="Top cities" description="Lower health means more websites to fix">
          {topCities.length === 0 ? <Empty>Search a city in the Lead Finder to fill this in.</Empty> : <PlaceList rows={topCities} label="Leads by city" />}
        </Section>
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

const money = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Users; label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function PlaceList({ rows, label, capitalize }: { rows: { name: string; leads: number; avgHealth: number | null }[]; label: string; capitalize?: boolean }) {
  return (
    <BarList
      label={label}
      rows={rows.map((r) => ({
        key: r.name,
        label: <span className={cn(capitalize && 'capitalize')}>{r.name}</span>,
        value: r.leads,
        valueText: plural(r.leads, 'lead'),
        hint: (
          <>
            Avg health <ScoreText score={r.avgHealth} />
          </>
        ),
      }))}
    />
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
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ))}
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

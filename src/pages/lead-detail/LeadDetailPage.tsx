import { ArrowLeft, ExternalLink, Play, SearchX } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ApiError } from '@/api/client';
import { SiteTypeBadge, StatusPill } from '@/components/shared/badges';
import { ScoreGauge, scoreTone } from '@/components/shared/score-gauge';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/primitives';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLeadAudits } from '@/hooks/useAudits';
import { useLead, useStartAudit } from '@/hooks/useLeads';
import { hostname } from '@/lib/format';
import { ActivityTab } from './ActivityTab';
import { AuditTab } from './AuditTab';
import { EmailTab } from './EmailTab';
import { OverviewTab } from './OverviewTab';
import { ReportTab } from './ReportTab';
import { ScreenshotsTab } from './ScreenshotsTab';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'audit', label: 'Audit' },
  { value: 'screenshots', label: 'Screenshots' },
  { value: 'report', label: 'Report' },
  { value: 'email', label: 'Email' },
  { value: 'activity', label: 'Activity' },
] as const;
type TabValue = (typeof TABS)[number]['value'];

export default function LeadDetailPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const lead = useLead(id);
  const audits = useLeadAudits(id);
  const start = useStartAudit();

  // Health aura: the colour field behind the glass takes this lead's health while its page is open.
  const health = lead.data?.healthScore;
  useEffect(() => {
    const root = document.documentElement;
    if (health === undefined) root.style.removeProperty('--aura-state');
    else root.style.setProperty('--aura-state', `var(--aura-${scoreTone(health)})`);
    return () => void root.style.removeProperty('--aura-state');
  }, [health]);

  const requested = params.get('tab');
  const tab: TabValue = TABS.some((t) => t.value === requested) ? (requested as TabValue) : 'overview';
  const active = audits.data?.some((a) => a.status === 'queued' || a.status === 'running');

  if (lead.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading lead">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (lead.isError) {
    if (lead.error instanceof ApiError && lead.error.status === 404) {
      return (
        <EmptyState
          icon={SearchX}
          title="Lead not found"
          description="It may have been deleted."
          action={
            <Link to="/leads" className={buttonVariants()}>
              Back to leads
            </Link>
          }
        />
      );
    }
    return <ErrorState error={lead.error} title="Could not load this lead" onRetry={() => void lead.refetch()} />;
  }

  const l = lead.data;
  return (
    <>
      <Link to="/leads" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground sm:min-h-8">
        <ArrowLeft className="size-4" aria-hidden />
        All leads
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <ScoreGauge score={l.healthScore} label={`Health score of ${l.businessName}`} size={64} />
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="break-words text-2xl font-semibold">{l.businessName}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <a href={l.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                {hostname(l.websiteUrl)}
                <ExternalLink className="size-3" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <StatusPill status={l.status} />
              <SiteTypeBadge type={l.siteType} />
              {l.siteDown && <span className="font-medium text-critical">Website down</span>}
              {l.leadScore !== undefined && <span>Lead score {l.leadScore}/100</span>}
            </div>
          </div>
        </div>
        <Button onClick={() => start.mutate(l.id)} loading={start.isPending} disabled={!!active}>
          <Play className="size-4" aria-hidden />
          {active ? 'Audit running' : l.lastAuditId ? 'Run audit again' : 'Run audit'}
        </Button>
      </header>

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList aria-label="Lead sections">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {/* Each tab only mounts (and loads its data) when opened */}
        <TabsContent value="overview">
          <OverviewTab lead={l} />
        </TabsContent>
        <TabsContent value="audit">
          <AuditTab lead={l} />
        </TabsContent>
        <TabsContent value="screenshots">
          <ScreenshotsTab lead={l} />
        </TabsContent>
        <TabsContent value="report">
          <ReportTab lead={l} />
        </TabsContent>
        <TabsContent value="email">
          <EmailTab lead={l} />
        </TabsContent>
        <TabsContent value="activity">
          <ActivityTab leadId={l.id} />
        </TabsContent>
      </Tabs>
    </>
  );
}

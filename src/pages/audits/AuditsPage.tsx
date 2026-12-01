import { ListChecks, RotateCcw, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuditStatusBadge } from '@/components/shared/badges';
import { Pagination } from '@/components/shared/pagination';
import { EmptyState, ErrorState, PageHeader } from '@/components/shared/states';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { useAuditQueue, useCancelAudit, useRetryAudit } from '@/hooks/useAudits';
import { AUDIT_STATUS_LABEL } from '@/lib/constants';
import { number, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AuditStatus, QueueAudit } from '@/types';

const PAGE_SIZE = 20;
const FILTERS: { value: 'all' | AuditStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'queued', label: AUDIT_STATUS_LABEL.queued },
  { value: 'running', label: AUDIT_STATUS_LABEL.running },
  { value: 'done', label: AUDIT_STATUS_LABEL.done },
  { value: 'failed', label: AUDIT_STATUS_LABEL.failed },
  { value: 'cancelled', label: AUDIT_STATUS_LABEL.cancelled },
];

function Progress({ a }: { a: QueueAudit }) {
  if (a.status === 'done') return <span className="text-sm text-muted-foreground">{a.siteDown ? 'Website is down' : `Health score ${a.healthScore ?? '—'}`}</span>;
  if (a.status === 'failed') return <span className="break-words text-sm text-critical">{a.error ?? 'Failed'}</span>;
  if (a.status === 'cancelled') return <span className="text-sm text-muted-foreground">Cancelled</span>;
  return (
    <div className="flex min-w-40 flex-col gap-1">
      <ProgressBar value={a.progress} label={`Progress of audit for ${a.lead?.businessName ?? 'lead'}`} />
      <span className="text-xs text-muted-foreground" role="status">
        {a.step}
      </span>
    </div>
  );
}

function Actions({ a }: { a: QueueAudit }) {
  const retry = useRetryAudit();
  const cancel = useCancelAudit();
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {(a.status === 'failed' || a.status === 'cancelled') && (
        <Button size="sm" variant="secondary" onClick={() => retry.mutate(a.id)} loading={retry.isPending && retry.variables === a.id}>
          <RotateCcw className="size-4" aria-hidden />
          Retry
        </Button>
      )}
      {a.status === 'queued' && (
        <Button size="sm" variant="secondary" onClick={() => cancel.mutate(a.id)} loading={cancel.isPending && cancel.variables === a.id}>
          <XCircle className="size-4" aria-hidden />
          Cancel
        </Button>
      )}
      {a.lead && (
        <Link to={`/leads/${a.lead.id}?tab=audit`} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          View lead
        </Link>
      )}
    </div>
  );
}

export default function AuditsPage() {
  const [filter, setFilter] = useState<'all' | AuditStatus>('all');
  const [page, setPage] = useState(1);
  const q = useAuditQueue({ status: filter === 'all' ? undefined : [filter], page, pageSize: PAGE_SIZE });
  const summary = q.data?.meta.summary;
  const rows = q.data?.data ?? [];

  return (
    <>
      <PageHeader title="Audits" description="Live progress of every website audit. This page updates by itself." />

      <section aria-label="Audit counts" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(['queued', 'running', 'done', 'failed'] as const).map((s) => (
          <Card key={s} className="flex flex-col gap-1 p-4">
            <span className="text-sm text-muted-foreground">{AUDIT_STATUS_LABEL[s]}</span>
            <span className={cn('text-2xl font-semibold', s === 'failed' && (summary?.failed ?? 0) > 0 && 'text-critical')}>{summary ? number(summary[s]) : '—'}</span>
          </Card>
        ))}
      </section>

      <div role="tablist" aria-label="Filter by status" className="flex gap-1 overflow-x-auto border-b">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            type="button"
            aria-selected={filter === f.value}
            onClick={() => {
              setFilter(f.value);
              setPage(1);
            }}
            className={cn('-mb-px h-11 shrink-0 border-b-2 px-3 text-sm font-medium', filter === f.value ? 'border-brand-mark text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}
          >
            {f.label}
          </button>
        ))}
      </div>

      {q.isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading audits">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} title="Could not load audits" onRetry={() => void q.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={filter === 'all' ? 'No audits yet' : `No ${AUDIT_STATUS_LABEL[filter].toLowerCase()} audits`}
          description={filter === 'all' ? 'Audits you start from the Lead Finder or a lead appear here with live progress.' : 'Nothing in this state right now.'}
          action={
            filter === 'all' ? (
              <Link to="/finder" className={buttonVariants()}>
                Find leads
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className={cn('flex flex-col gap-4', q.isPlaceholderData && 'opacity-60')}>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Business</TH>
                  <TH>Status</TH>
                  <TH>Progress</TH>
                  <TH>Queued</TH>
                  <TH className="text-right">Actions</TH>
                </tr>
              </THead>
              <TBody>
                {rows.map((a) => (
                  <TR key={a.id}>
                    <TD className="font-medium">{a.lead?.businessName ?? <span className="text-muted-foreground">Deleted lead</span>}</TD>
                    <TD>
                      <AuditStatusBadge status={a.status} />
                    </TD>
                    <TD>
                      <Progress a={a} />
                    </TD>
                    <TD className="whitespace-nowrap text-muted-foreground">{timeAgo(a.createdAt)}</TD>
                    <TD>
                      <Actions a={a} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((a) => (
              <li key={a.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{a.lead?.businessName ?? 'Deleted lead'}</span>
                    <AuditStatusBadge status={a.status} />
                  </div>
                  <Progress a={a} />
                  <p className="text-xs text-muted-foreground">Queued {timeAgo(a.createdAt)}</p>
                  <Actions a={a} />
                </Card>
              </li>
            ))}
          </ul>

          {q.data && <Pagination page={q.data.meta.page} pageSize={q.data.meta.pageSize} total={q.data.meta.total} onPage={setPage} />}
        </div>
      )}
    </>
  );
}

import { Download, ExternalLink, FileText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '@/api/client';
import { reportUrl } from '@/api/outreach';
import { EmptyState, ErrorState, PageHeader } from '@/components/shared/states';
import { buttonVariants } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Card, Skeleton } from '@/components/ui/primitives';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { useReports } from '@/hooks/useOutreach';
import { dateTime, plural } from '@/lib/format';
import type { Report } from '@/types';

const kb = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

function Actions({ r }: { r: Report }) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <a href={reportUrl(r.id, API_URL, true)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
        <ExternalLink className="size-4" aria-hidden />
        Open
        <span className="sr-only"> report for {r.businessName} (new tab)</span>
      </a>
      <a href={reportUrl(r.id, API_URL)} download className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
        <Download className="size-4" aria-hidden />
        Download
        <span className="sr-only"> report for {r.businessName}</span>
      </a>
      <Link to={`/leads/${r.leadId}?tab=email`} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
        Email it
      </Link>
    </div>
  );
}

export default function ReportsPage() {
  const q = useReports();
  const [search, setSearch] = useState('');
  const rows = useMemo(() => (q.data ?? []).filter((r) => !search.trim() || (r.businessName ?? '').toLowerCase().includes(search.trim().toLowerCase())), [q.data, search]);

  return (
    <>
      <PageHeader title="Reports" description="Every PDF report you created. Open, download or email it." />
      <Field label="Search by business" className="max-w-sm">
        {(a) => (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" className="pl-10" {...a} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
      </Field>

      {q.isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading reports">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} title="Could not load reports" onRetry={() => void q.refetch()} />
      ) : (q.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports yet"
          description="Open a lead, then the Report tab, and generate its PDF."
          action={
            <Link to="/leads" className={buttonVariants()}>
              Go to leads
            </Link>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState icon={Search} title="No reports match" description="Try a different business name." />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Business</TH>
                  <TH>Created</TH>
                  <TH>Issues</TH>
                  <TH>Score</TH>
                  <TH>Size</TH>
                  <TH className="text-right">Actions</TH>
                </tr>
              </THead>
              <TBody>
                {rows.map((r) => (
                  <TR key={r.id}>
                    <TD>
                      <Link to={`/leads/${r.leadId}?tab=report`} className="font-medium underline-offset-4 hover:underline">
                        {r.businessName}
                      </Link>
                    </TD>
                    <TD className="whitespace-nowrap text-muted-foreground">{dateTime(r.createdAt)}</TD>
                    <TD>{r.issueCount}</TD>
                    <TD>{r.healthScore ?? '—'}</TD>
                    <TD className="whitespace-nowrap text-muted-foreground">{kb(r.sizeBytes)}</TD>
                    <TD>
                      <Actions r={r} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((r) => (
              <li key={r.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <Link to={`/leads/${r.leadId}?tab=report`} className="font-medium underline-offset-4 hover:underline">
                    {r.businessName}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {dateTime(r.createdAt)} · {plural(r.issueCount, 'issue')} · {kb(r.sizeBytes)}
                  </p>
                  <Actions r={r} />
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

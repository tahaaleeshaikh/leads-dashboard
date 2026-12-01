import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type OnChangeFn, type RowSelectionState, type SortingState, type VisibilityState } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, ExternalLink, Mail, MessageCircle, Phone, Play, Plus, Share2, Smartphone, Tag, Trash2, UserRound, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { LeadFilters } from '@/api/leads';
import { AddLeadDialog } from '@/components/leads/AddLeadDialog';
import { SiteTypeBadge, StatusPill } from '@/components/shared/badges';
import { Pagination } from '@/components/shared/pagination';
import { ScoreGauge } from '@/components/shared/score-gauge';
import { EmptyState, ErrorState, PageHeader } from '@/components/shared/states';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown';
import { Field, Input, Select } from '@/components/ui/input';
import { Card, CheckboxCell, Checkbox, Skeleton } from '@/components/ui/primitives';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { useDebounce } from '@/hooks/useDebounce';
import { contactsPending, useBulkLeads, useLeadOptions, useLeads } from '@/hooks/useLeads';
import { LEAD_STATUSES, SITE_TYPES } from '@/lib/constants';
import { hostname, plural, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Lead, LeadStatus } from '@/types';

const PAGE_SIZE = 20;
const SORTABLE = new Set(['businessName', 'healthScore', 'leadScore', 'issueCount', 'status', 'lastActivityAt']);
const num = (v: string | null) => (v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);

function useFilters() {
  const [params, setParams] = useSearchParams();
  const filters: LeadFilters = useMemo(
    () => ({
      q: params.get('q') ?? undefined,
      status: (params.get('status')?.split(',').filter((s) => LEAD_STATUSES.some((x) => x.value === s)) as LeadStatus[] | undefined) || undefined,
      niche: params.get('niche') ?? undefined,
      country: params.get('country') ?? undefined,
      tag: params.get('tag') ?? undefined,
      healthMin: num(params.get('healthMin')),
      healthMax: num(params.get('healthMax')),
      hasEmail: params.get('hasEmail') === 'true' ? true : params.get('hasEmail') === 'false' ? false : undefined,
      siteType: SITE_TYPES.some((t) => t.value === params.get('siteType')) ? params.get('siteType')! : undefined,
      sort: SORTABLE.has(params.get('sort') ?? '') ? params.get('sort')! : 'createdAt',
      order: params.get('order') === 'asc' ? 'asc' : 'desc',
      page: Math.max(1, num(params.get('page')) ?? 1),
      pageSize: PAGE_SIZE,
    }),
    [params],
  );
  const set = (patch: Record<string, string | number | undefined>, keepPage = false) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v === undefined || v === '') next.delete(k);
          else next.set(k, String(v));
        }
        if (!keepPage && !('page' in patch)) next.delete('page');
        return next;
      },
      { replace: true },
    );
  };
  const clear = () => setParams({}, { replace: true });
  const active = ['q', 'status', 'niche', 'country', 'tag', 'healthMin', 'healthMax', 'hasEmail', 'siteType'].filter((k) => params.has(k));
  return { filters, set, clear, activeCount: active.length };
}

function SortHeader({ label, field, filters, onSort }: { label: string; field: string; filters: LeadFilters; onSort: (field: string) => void }) {
  const active = filters.sort === field;
  const Icon = !active ? ArrowUpDown : filters.order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="-mx-3 flex h-11 items-center gap-1 px-3 text-xs font-medium hover:text-foreground"
      aria-label={`Sort by ${label}${active ? `, currently ${filters.order === 'asc' ? 'ascending' : 'descending'}` : ''}`}
    >
      {label}
      <Icon className={cn('size-3', !active && 'opacity-50')} aria-hidden />
    </button>
  );
}

function AddTagDialog({ open, onOpenChange, count, onSubmit, loading }: { open: boolean; onOpenChange: (o: boolean) => void; count: number; onSubmit: (tag: string) => void; loading: boolean }) {
  const [tag, setTag] = useState('');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Add a tag" description={`The tag will be added to ${plural(count, 'lead')}.`}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (tag.trim()) onSubmit(tag.trim());
          }}
        >
          <Field label="Tag">{(a) => <Input autoFocus maxLength={60} {...a} value={tag} onChange={(e) => setTag(e.target.value)} />}</Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading} disabled={!tag.trim()}>
              Add tag
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function LeadsPage() {
  const { filters, set, clear, activeCount } = useFilters();
  const query = useLeads(filters);
  const options = useLeadOptions();
  const bulk = useBulkLeads();

  const [searchText, setSearchText] = useState(filters.q ?? '');
  const debounced = useDebounce(searchText, 300);
  useEffect(() => {
    if ((debounced || undefined) !== filters.q) set({ q: debounced || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  // keep the box in sync when the URL changes elsewhere (global search, clear filters)
  useEffect(() => setSearchText(filters.q ?? ''), [filters.q]);

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({ email: false });
  const [tagOpen, setTagOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Selection belongs to the visible filter/page
  const resetKey = JSON.stringify({ ...filters, pageSize: 0 });
  useEffect(() => setRowSelection({}), [resetKey]);

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const sorting: SortingState = [{ id: filters.sort, desc: filters.order === 'desc' }];
  const onSortingChange: OnChangeFn<SortingState> = () => undefined; // sorting is driven by the URL through the header buttons

  const onSort = (field: string) => {
    if (filters.sort === field) set({ order: filters.order === 'asc' ? 'desc' : 'asc' });
    else set({ sort: field, order: field === 'businessName' ? 'asc' : 'desc' });
  };

  const columns = useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        id: 'select',
        enableHiding: false,
        header: ({ table }) => (
          <CheckboxCell
            label="Select all leads on this page"
            checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(v === true)}
          />
        ),
        cell: ({ row }) => <CheckboxCell label={`Select ${row.original.businessName}`} checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(v === true)} />,
      },
      {
        id: 'businessName',
        header: () => <SortHeader label="Business" field="businessName" filters={filters} onSort={onSort} />,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex min-w-48 flex-col">
            <Link to={`/leads/${row.original.id}`} className="font-medium underline-offset-4 hover:underline">
              {row.original.businessName}
            </Link>
            <a href={row.original.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:underline">
              {hostname(row.original.websiteUrl)}
              <ExternalLink className="size-3" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        ),
      },
      { id: 'email', header: 'Email', cell: ({ row }) => row.original.email || <span className="text-muted-foreground">—</span> },
      { id: 'phone', header: 'Phone', cell: ({ row }) => <span className="whitespace-nowrap">{row.original.phone || <span className="text-muted-foreground">—</span>}</span> },
      { id: 'reach', header: 'Reach', cell: ({ row }) => <ReachIcons lead={row.original} /> },
      { id: 'siteType', header: 'Website', cell: ({ row }) => (row.original.siteType ? <SiteTypeBadge type={row.original.siteType} /> : <span className="text-muted-foreground">—</span>) },
      {
        id: 'healthScore',
        header: () => <SortHeader label="Health" field="healthScore" filters={filters} onSort={onSort} />,
        cell: ({ row }) => <ScoreGauge score={row.original.healthScore} label={`Health score of ${row.original.businessName}`} size={40} />,
      },
      { id: 'leadScore', header: () => <SortHeader label="Lead score" field="leadScore" filters={filters} onSort={onSort} />, cell: ({ row }) => (row.original.leadScore === undefined ? <span className="text-muted-foreground">—</span> : <span className="font-medium">{row.original.leadScore}</span>) },
      { id: 'issueCount', header: () => <SortHeader label="Issues" field="issueCount" filters={filters} onSort={onSort} />, cell: ({ row }) => (row.original.lastAuditId ? row.original.issueCount : <span className="text-muted-foreground">—</span>) },
      { id: 'status', header: () => <SortHeader label="Status" field="status" filters={filters} onSort={onSort} />, cell: ({ row }) => <StatusPill status={row.original.status} /> },
      { id: 'lastActivityAt', header: () => <SortHeader label="Last activity" field="lastActivityAt" filters={filters} onSort={onSort} />, cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{timeAgo(row.original.lastActivityAt)}</span> },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters.sort, filters.order],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (r) => r.id,
    state: { sorting, rowSelection, columnVisibility },
    onSortingChange,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    enableRowSelection: true,
  });

  const selectedIds = Object.keys(rowSelection).filter((k) => rowSelection[k]);
  const hasFilters = activeCount > 0;
  const toggleable = table.getAllLeafColumns().filter((c) => c.getCanHide());
  const labels: Record<string, string> = { email: 'Email', phone: 'Phone', reach: 'Reach', siteType: 'Website', healthScore: 'Health', leadScore: 'Lead score', issueCount: 'Issues', status: 'Status', lastActivityAt: 'Last activity' };

  return (
    <>
      <PageHeader
        title="Leads"
        description="Every business you saved, with audit scores and status."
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
              Find leads
            </Link>
          </>
        }
      />

      <Card className="flex flex-col gap-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search" className="sm:col-span-2 lg:col-span-1">
            {(a) => <Input type="search" placeholder="Name, website, email or phone" {...a} value={searchText} onChange={(e) => setSearchText(e.target.value)} />}
          </Field>
          <Field label="Status">
            {(a) => (
              <Select {...a} value={filters.status?.[0] ?? ''} onChange={(e) => set({ status: e.target.value || undefined })}>
                <option value="">All statuses</option>
                {LEAD_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Niche">
            {(a) => (
              <Select {...a} value={filters.niche ?? ''} onChange={(e) => set({ niche: e.target.value || undefined })}>
                <option value="">All niches</option>
                {options.data?.niches.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Country">
            {(a) => (
              <Select {...a} value={filters.country ?? ''} onChange={(e) => set({ country: e.target.value || undefined })}>
                <option value="">All countries</option>
                {options.data?.countries.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Tag / list">
            {(a) => (
              <Select {...a} value={filters.tag ?? ''} onChange={(e) => set({ tag: e.target.value || undefined })}>
                <option value="">All tags</option>
                {options.data?.tags.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Has email">
            {(a) => (
              <Select {...a} value={filters.hasEmail === undefined ? '' : String(filters.hasEmail)} onChange={(e) => set({ hasEmail: e.target.value || undefined })}>
                <option value="">Any</option>
                <option value="true">With email</option>
                <option value="false">Without email</option>
              </Select>
            )}
          </Field>
          <Field label="Website type">
            {(a) => (
              <Select {...a} value={filters.siteType ?? ''} onChange={(e) => set({ siteType: e.target.value || undefined })}>
                <option value="">Any</option>
                {SITE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Health score from">
            {(a) => <Input type="number" min={0} max={100} placeholder="0" {...a} value={filters.healthMin ?? ''} onChange={(e) => set({ healthMin: e.target.value })} />}
          </Field>
          <Field label="Health score to">
            {(a) => <Input type="number" min={0} max={100} placeholder="100" {...a} value={filters.healthMax ?? ''} onChange={(e) => set({ healthMax: e.target.value })} />}
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <X className="size-4" aria-hidden />
              Clear {plural(activeCount, 'filter')}
            </Button>
          )}
          <div className="ml-auto hidden md:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm">
                  <Columns3 className="size-4" aria-hidden />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Show columns</DropdownMenuLabel>
                {toggleable.map((c) => (
                  <DropdownMenuCheckboxItem key={c.id} checked={c.getIsVisible()} onCheckedChange={(v) => c.toggleVisibility(v === true)} onSelect={(e) => e.preventDefault()}>
                    {labels[c.id] ?? c.id}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </Card>

      {selectedIds.length > 0 && (
        <div role="region" aria-label="Bulk actions" className="flex flex-wrap items-center gap-2 rounded-lg border bg-brand-soft p-3">
          <span className="text-sm font-medium">{selectedIds.length} selected</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" onClick={() => bulk.mutate({ ids: selectedIds, operation: { action: 'audit' } }, { onSuccess: () => setRowSelection({}) })} loading={bulk.isPending && bulk.variables?.operation.action === 'audit'}>
              <Play className="size-4" aria-hidden />
              Audit
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setTagOpen(true)}>
              <Tag className="size-4" aria-hidden />
              Add tag
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="secondary">
                  Change status
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {LEAD_STATUSES.map((s) => (
                  <DropdownMenuItem key={s.value} onSelect={() => bulk.mutate({ ids: selectedIds, operation: { action: 'status', value: s.value } }, { onSuccess: () => setRowSelection({}) })}>
                    {s.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" aria-hidden />
              Delete
            </Button>
          </div>
        </div>
      )}

      {query.isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading leads">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="Could not load leads" onRetry={() => void query.refetch()} />
      ) : rows.length === 0 ? (
        hasFilters ? (
          <EmptyState icon={Users} title="No leads match these filters" description="Try removing a filter or searching for something else." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
        ) : (
          <EmptyState
            icon={Users}
            title="No leads yet"
            description="Find businesses with the Lead Finder, or add one by hand."
            action={
              <Link to="/finder" className={buttonVariants()}>
                Find leads
              </Link>
            }
          />
        )
      ) : (
        <div className={cn('flex flex-col gap-4', query.isPlaceholderData && 'opacity-60')}>
          {/* Desktop: table */}
          <div className="hidden md:block">
            <Table>
              <THead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => (
                      <TH key={h.id} aria-sort={SORTABLE.has(h.column.id) && filters.sort === h.column.id ? (filters.order === 'asc' ? 'ascending' : 'descending') : undefined}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </TH>
                    ))}
                  </tr>
                ))}
              </THead>
              <TBody>
                {table.getRowModel().rows.map((row) => (
                  <TR key={row.id} data-selected={row.getIsSelected()}>
                    {row.getVisibleCells().map((cell) => (
                      <TD key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TD>
                    ))}
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>

          {/* Mobile: cards */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((l) => (
              <li key={l.id}>
                <Card className="flex flex-col gap-3 p-4" data-selected={!!rowSelection[l.id]}>
                  <div className="flex items-start gap-3">
                    <Checkbox aria-label={`Select ${l.businessName}`} className="mt-1" checked={!!rowSelection[l.id]} onCheckedChange={(v) => setRowSelection((s) => ({ ...s, [l.id]: v === true }))} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link to={`/leads/${l.id}`} className="font-medium underline-offset-4 hover:underline">
                        {l.businessName}
                      </Link>
                      <span className="truncate text-xs text-muted-foreground">{hostname(l.websiteUrl)}</span>
                    </div>
                    <ScoreGauge score={l.healthScore} label={`Health score of ${l.businessName}`} size={44} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <StatusPill status={l.status} />
                    {l.lastAuditId && <span className="text-muted-foreground">{plural(l.issueCount, 'issue')}</span>}
                    {l.leadScore !== undefined && <span className="text-muted-foreground">Lead score {l.leadScore}</span>}
                    <span className="ml-auto text-xs text-muted-foreground">{timeAgo(l.lastActivityAt)}</span>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          {meta && <Pagination page={meta.page} pageSize={meta.pageSize} total={meta.total} onPage={(p) => set({ page: p }, true)} />}
        </div>
      )}

      <AddTagDialog
        open={tagOpen}
        onOpenChange={setTagOpen}
        count={selectedIds.length}
        loading={bulk.isPending}
        onSubmit={(tag) =>
          bulk.mutate(
            { ids: selectedIds, operation: { action: 'addTag', value: tag } },
            {
              onSuccess: () => {
                setTagOpen(false);
                setRowSelection({});
              },
            },
          )
        }
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${plural(selectedIds.length, 'lead')}?`}
        description="This also deletes their audits, screenshots and activity. This cannot be undone."
        confirmLabel="Delete leads"
        loading={bulk.isPending}
        onConfirm={() =>
          bulk.mutate(
            { ids: selectedIds, operation: { action: 'delete' } },
            {
              onSuccess: () => {
                setDeleteOpen(false);
                setRowSelection({});
              },
            },
          )
        }
      />
    </>
  );
}

/** Which ways to reach the business were found. Each icon has a text label for screen readers and a tooltip. */
function ReachIcons({ lead }: { lead: Lead }) {
  const socials = Object.values(lead.socials ?? {}).filter(Boolean).length;
  const items = [
    { on: !!lead.ownerName, Icon: UserRound, label: lead.ownerName ? `Owner: ${lead.ownerName}` : '' },
    { on: !!lead.email, Icon: Mail, label: 'Email' },
    { on: !!lead.phone || (lead.phones?.length ?? 0) > 0, Icon: Phone, label: 'Phone' },
    { on: !!lead.whatsappUrl, Icon: MessageCircle, label: 'WhatsApp' },
    { on: socials > 0, Icon: Share2, label: socials ? plural(socials, 'social profile') : '' },
    { on: (lead.apps?.length ?? 0) > 0, Icon: Smartphone, label: lead.apps?.length ? plural(lead.apps.length, 'app') : '' },
  ].filter((i) => i.on);
  if (items.length === 0) return <span className="text-muted-foreground">{contactsPending(lead) ? 'Checking...' : '—'}</span>;
  return (
    <ul className="flex items-center gap-1.5" aria-label="Contact details found">
      {items.map(({ Icon, label }) => (
        <li key={label} title={label} className="flex size-6 items-center justify-center rounded-md bg-muted text-foreground">
          <Icon className="size-3.5" aria-hidden />
          <span className="sr-only">{label}</span>
        </li>
      ))}
    </ul>
  );
}

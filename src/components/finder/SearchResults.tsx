import { ExternalLink, ListPlus, Phone, Play, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusPill } from '@/components/shared/badges';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { CheckboxCell, Card } from '@/components/ui/primitives';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/primitives';
import { hostname, plural } from '@/lib/format';
import type { Candidate } from '@/types';

interface Props {
  results: Candidate[];
  selected: Set<string>;
  onSelectedChange: (next: Set<string>) => void;
  onAudit: (placeIds: string[]) => void;
  onSave: (placeIds: string[], listName: string) => void;
  auditingIds: Set<string>;
  busy: boolean;
}

function Rating({ c }: { c: Candidate }) {
  if (c.rating === undefined) return <span className="text-muted-foreground">No rating</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="size-3 fill-warning text-warning" aria-hidden />
      <span className="font-medium">{c.rating.toFixed(1)}</span>
      {c.ratingCount !== undefined && <span className="text-muted-foreground">({c.ratingCount})</span>}
    </span>
  );
}

function Website({ c }: { c: Candidate }) {
  if (!c.websiteUrl) return <span className="text-muted-foreground">No website</span>;
  return (
    <a href={c.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
      {hostname(c.websiteUrl)}
      <ExternalLink className="size-3" aria-hidden />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

function Status({ c }: { c: Candidate }) {
  if (!c.leadStatus || !c.leadId) return <span className="text-muted-foreground">Not saved</span>;
  return (
    <Link to={`/leads/${c.leadId}`} className="inline-flex" aria-label={`Open lead ${c.businessName}`}>
      <StatusPill status={c.leadStatus} />
    </Link>
  );
}

export function SaveToListDialog({ open, onOpenChange, count, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; count: number; onSave: (name: string) => void; loading: boolean }) {
  const [name, setName] = useState('');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Save to list" description={`Save ${plural(count, 'business', 'businesses')} as leads. Lists are tags you can filter by on the Leads page.`}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(name.trim());
          }}
        >
          <Field label="List name (optional)" hint="For example Dentists Lahore">
            {(a) => <Input autoFocus maxLength={60} {...a} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Save leads
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SearchResults({ results, selected, onSelectedChange, onAudit, onSave, auditingIds, busy }: Props) {
  const [saveOpen, setSaveOpen] = useState(false);
  const selectable = results.filter((r) => r.websiteUrl);
  const allSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.placeId));
  const someSelected = selected.size > 0 && !allSelected;

  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    onSelectedChange(next);
  };
  const toggleAll = (on: boolean) => onSelectedChange(on ? new Set(selectable.map((r) => r.placeId)) : new Set());
  const ids = [...selected];

  return (
    <div className="flex flex-col gap-4">
      {selected.size > 0 && (
        <div role="region" aria-label="Bulk actions" className="flex flex-wrap items-center gap-2 rounded-lg border bg-brand-soft p-3">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" onClick={() => onAudit(ids)} loading={busy}>
              <Play className="size-4" aria-hidden />
              Audit selected
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSaveOpen(true)}>
              <ListPlus className="size-4" aria-hidden />
              Save to list
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onSelectedChange(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Desktop: table */}
      <div className="hidden md:block">
        <Table>
          <THead>
            <tr>
              <TH className="w-10">
                <CheckboxCell label="Select all businesses" checked={allSelected ? true : someSelected ? 'indeterminate' : false} onCheckedChange={(v) => toggleAll(v === true)} />
              </TH>
              <TH>Business</TH>
              <TH>Website</TH>
              <TH>Phone</TH>
              <TH>Rating</TH>
              <TH>Status</TH>
              <TH className="text-right">Action</TH>
            </tr>
          </THead>
          <TBody>
            {results.map((c) => (
              <TR key={c.placeId} data-selected={selected.has(c.placeId)}>
                <TD>
                  <CheckboxCell label={`Select ${c.businessName}`} disabled={!c.websiteUrl} checked={selected.has(c.placeId)} onCheckedChange={(v) => toggle(c.placeId, v === true)} />
                </TD>
                <TD>
                  <div className="flex max-w-64 flex-col">
                    <span className="font-medium">{c.businessName}</span>
                    <span className="truncate text-xs text-muted-foreground">{c.address}</span>
                  </div>
                </TD>
                <TD>
                  <Website c={c} />
                </TD>
                <TD className="whitespace-nowrap">{c.phone || <span className="text-muted-foreground">—</span>}</TD>
                <TD className="whitespace-nowrap">
                  <Rating c={c} />
                </TD>
                <TD>
                  <Status c={c} />
                </TD>
                <TD className="text-right">
                  <Button size="sm" variant="secondary" disabled={!c.websiteUrl} loading={auditingIds.has(c.placeId)} onClick={() => onAudit([c.placeId])} aria-label={`Audit ${c.businessName}`}>
                    <Play className="size-4" aria-hidden />
                    Audit
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>

      {/* Mobile: cards */}
      <ul className="flex flex-col gap-3 md:hidden">
        {results.map((c) => (
          <li key={c.placeId}>
            <Card className="flex flex-col gap-3 p-4" data-selected={selected.has(c.placeId)}>
              <div className="flex items-start gap-3">
                <Checkbox aria-label={`Select ${c.businessName}`} className="mt-1" disabled={!c.websiteUrl} checked={selected.has(c.placeId)} onCheckedChange={(v) => toggle(c.placeId, v === true)} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-medium">{c.businessName}</span>
                  <span className="text-xs text-muted-foreground">{c.address}</span>
                </div>
                <Status c={c} />
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Website</dt>
                  <dd className="truncate">
                    <Website c={c} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Rating</dt>
                  <dd>
                    <Rating c={c} />
                  </dd>
                </div>
                {c.phone && (
                  <div className="col-span-2">
                    <dt className="text-xs text-muted-foreground">Phone</dt>
                    <dd className="flex items-center gap-1">
                      <Phone className="size-3" aria-hidden />
                      {c.phone}
                    </dd>
                  </div>
                )}
              </dl>
              <Button variant="secondary" disabled={!c.websiteUrl} loading={auditingIds.has(c.placeId)} onClick={() => onAudit([c.placeId])}>
                <Play className="size-4" aria-hidden />
                Audit this website
              </Button>
            </Card>
          </li>
        ))}
      </ul>

      <SaveToListDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        count={selected.size}
        loading={busy}
        onSave={(name) => {
          onSave(ids, name);
          setSaveOpen(false);
        }}
      />
    </div>
  );
}

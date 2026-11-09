import { Eye, EyeOff, ExternalLink, Image as ImageIcon, Lightbulb, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, SeverityBadge } from '@/components/shared/badges';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/input';
import { Card } from '@/components/ui/primitives';
import { CATEGORY_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { Issue } from '@/types';

/** Renders evidence values (text, numbers, lists, objects) readably. */
export function EvidenceValue({ value }: { value: unknown }) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return <p className="break-words text-sm">{String(value)}</p>;
  if (Array.isArray(value) && value.every((v) => typeof v === 'string')) {
    return (
      <ul className="list-disc pl-4 text-sm">
        {(value as string[]).map((v, i) => (
          <li key={i} className="break-all">
            {v}
          </li>
        ))}
      </ul>
    );
  }
  return <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs">{JSON.stringify(value, null, 2)}</pre>;
}

function EditDialog({ issue, open, onOpenChange, onSave, saving }: { issue: Issue; open: boolean; onOpenChange: (o: boolean) => void; onSave: (text: string) => void; saving: boolean }) {
  const [text, setText] = useState(issue.editedText);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Edit issue wording" description="Your wording replaces the description for this issue. The evidence and facts stay unchanged.">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(text.trim());
          }}
        >
          <p className="text-sm font-medium">{issue.title}</p>
          <Field label="Your description" hint="Leave empty to go back to the default text.">
            {(a) => <Textarea autoFocus maxLength={2000} rows={5} {...a} value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface Props {
  issue: Issue;
  onToggleHidden: (hidden: boolean) => void;
  onEdit: (text: string) => Promise<void> | void;
  saving: boolean;
  /** Link to the screenshot that supports this issue */
  screenshotHref?: string;
}

export function IssueCard({ issue, onToggleHidden, onEdit, saving, screenshotHref }: Props) {
  const [editing, setEditing] = useState(false);
  const description = issue.editedText || issue.explanation || issue.impact;
  const hasEvidence = issue.evidence && (issue.evidence.url || (issue.evidence.value !== undefined && issue.evidence.value !== ''));

  return (
    <Card className={cn('flex flex-col gap-3 p-4', issue.hidden && 'opacity-60')}>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={issue.severity} />
        <span className="text-xs text-muted-foreground">{CATEGORY_LABEL[issue.category]}</span>
        {issue.editedText && <Badge className="bg-muted text-muted-foreground">Edited</Badge>}
        {issue.hidden && <Badge className="bg-muted text-muted-foreground">Hidden</Badge>}
      </div>
      <h3 className="text-base font-semibold">{issue.title}</h3>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}

      {issue.fixHint && (
        <p className="flex items-start gap-2 rounded-md bg-muted p-3 text-sm">
          <Lightbulb className="mt-1 size-4 shrink-0 text-warning" aria-hidden />
          <span>
            <span className="font-medium">How to fix: </span>
            {issue.fixHint}
          </span>
        </p>
      )}

      {hasEvidence && (
        <details className="text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium sm:min-h-8">Evidence</summary>
          <div className="mt-2 flex flex-col gap-2 border-l-2 pl-3">
            {issue.evidence?.url && (
              <a href={issue.evidence.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all underline-offset-4 hover:underline">
                {issue.evidence.url}
                <ExternalLink className="size-3 shrink-0" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            <EvidenceValue value={issue.evidence?.value} />
          </div>
        </details>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => onToggleHidden(!issue.hidden)} aria-label={`${issue.hidden ? 'Show' : 'Hide'} issue: ${issue.title}`}>
          {issue.hidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
          {issue.hidden ? 'Show' : 'Hide'}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)} aria-label={`Edit wording of issue: ${issue.title}`}>
          <Pencil className="size-4" aria-hidden />
          Edit text
        </Button>
        {issue.evidence?.screenshotId && screenshotHref && (
          <Link to={screenshotHref} className="inline-flex min-h-11 items-center gap-1 px-3 text-sm underline-offset-4 hover:underline sm:min-h-8">
            <ImageIcon className="size-4" aria-hidden />
            See screenshot
          </Link>
        )}
      </div>

      {editing && (
        <EditDialog
          issue={issue}
          open={editing}
          onOpenChange={setEditing}
          saving={saving}
          onSave={async (text) => {
            await onEdit(text);
            setEditing(false);
          }}
        />
      )}
    </Card>
  );
}

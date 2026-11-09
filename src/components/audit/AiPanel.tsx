import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/primitives';
import { useExplain } from '@/hooks/useOutreach';
import { useSettings } from '@/hooks/useSettings';
import { dateTime } from '@/lib/format';
import type { Audit, Issue } from '@/types';

/** Shows the AI summary and top priorities of an audit, and lets the user (re)generate them. */
export function AiPanel({ audit, issues }: { audit: Audit; issues: Issue[] }) {
  const settings = useSettings();
  const explain = useExplain(audit.id);
  const status = audit.ai?.status ?? 'none';
  const busy = status === 'queued' || status === 'running';
  const available = settings.data?.capabilities.ai !== false;
  const byId = new Map(issues.map((i) => [i.id, i]));
  const priorities = (audit.ai?.priorities ?? []).filter((p) => byId.has(p.issueId));

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Sparkles className="size-4 text-brand" aria-hidden />
            Plain-language summary
          </h2>
          {available && (
            <Button size="sm" variant="secondary" onClick={() => explain.mutate()} loading={explain.isPending} disabled={busy || issues.length === 0}>
              {status === 'done' ? 'Write again' : 'Explain with AI'}
            </Button>
          )}
        </div>

        {busy && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            The AI is writing explanations for each issue...
          </p>
        )}
        {status === 'failed' && (
          <p role="alert" className="text-sm text-critical">
            The explanation could not be written: {audit.ai?.error ?? 'unknown reason'}
          </p>
        )}
        {status === 'none' && !busy && (
          <p className="text-sm text-muted-foreground">
            {available ? 'Let the AI explain each problem in simple words and say what matters most. It only uses the issues found in this audit.' : 'AI explanations are not set up on the server.'}
          </p>
        )}
        {(status === 'done' || status === 'skipped') && audit.ai?.summary && <p className="text-sm">{audit.ai.summary}</p>}
        {status === 'done' && priorities.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Fix these first</h3>
            <ol className="list-decimal pl-5 text-sm">
              {priorities.map((p) => (
                <li key={p.issueId} className="py-1">
                  <span className="font-medium">{byId.get(p.issueId)!.title}</span>
                  {p.reason && <span className="text-muted-foreground"> — {p.reason}</span>}
                </li>
              ))}
            </ol>
          </div>
        )}
        {status === 'done' && audit.ai?.generatedAt && <p className="text-xs text-muted-foreground">Written by AI on {dateTime(audit.ai.generatedAt)} from the measured results. Edit any issue text below if you want different wording.</p>}
      </CardContent>
    </Card>
  );
}

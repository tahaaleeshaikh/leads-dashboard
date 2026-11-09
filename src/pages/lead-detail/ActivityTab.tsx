import { Activity as ActivityIcon, AtSign, CheckCircle2, CircleDot, EyeOff, FilePlus2, FileText, Mail, MessageSquare, Pencil, Play, RefreshCw, Send, Sparkles, XCircle, type LucideIcon } from 'lucide-react';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/primitives';
import { useLeadActivities } from '@/hooks/useLeads';
import { dateTime, timeAgo } from '@/lib/format';
import type { Activity } from '@/types';

function describe(a: Activity): { text: string; icon: LucideIcon } {
  const d = a.data as Record<string, unknown>;
  switch (a.type) {
    case 'lead_created':
      return { text: d.source === 'search' ? 'Lead saved from a search' : 'Lead added manually', icon: FilePlus2 };
    case 'audit_queued':
      return { text: 'Audit queued', icon: Play };
    case 'audit_started':
      return { text: 'Audit started', icon: RefreshCw };
    case 'audit_done':
      return {
        text: d.siteDown ? 'Audit finished: the website is down' : `Audit finished: health score ${d.healthScore ?? '—'}, ${d.issues ?? 0} issues, ${d.checksRun ?? 0} checks run`,
        icon: CheckCircle2,
      };
    case 'audit_failed':
      return { text: `Audit failed: ${String(d.error ?? 'unknown reason')}`, icon: XCircle };
    case 'status_changed':
      return { text: `Status changed from ${String(d.from)} to ${String(d.to)}`, icon: CircleDot };
    case 'note_updated':
      return { text: 'Notes updated', icon: MessageSquare };
    case 'issue_hidden':
      return { text: `${d.hidden ? 'Hid' : 'Showed'} an issue: ${String(d.title ?? '')}`, icon: EyeOff };
    case 'issue_edited':
      return { text: `Edited the wording of an issue: ${String(d.title ?? '')}`, icon: Pencil };
    case 'ai_analysis_done':
      return { text: `AI wrote plain-language explanations for ${d.explained ?? 0} issues`, icon: Sparkles };
    case 'ai_analysis_failed':
      return { text: `AI explanations failed: ${String(d.error ?? 'unknown reason')}`, icon: XCircle };
    case 'contact_found':
      return { text: `Email address found: ${String(d.email)} (${String(d.kind)}, ${String(d.source)})`, icon: AtSign };
    case 'report_generated':
      return { text: `PDF report created with ${d.issues ?? 0} issues`, icon: FileText };
    case 'email_drafted':
      return { text: `Email draft written (${String(d.tone)}, ${String(d.language).replace('_', ' ')})`, icon: Mail };
    case 'email_test_sent':
      return { text: `Test email sent to ${String(d.to)}`, icon: Send };
    case 'email_sent':
      return { text: `Email sent to ${String(d.to)}: ${String(d.subject)}${d.withReport ? ' (PDF attached)' : ''}`, icon: Send };
    case 'email_failed':
      return { text: `Email could not be sent: ${String(d.error ?? 'unknown reason')}`, icon: XCircle };
    default:
      return { text: a.type.replace(/_/g, ' '), icon: ActivityIcon };
  }
}

export function ActivityTab({ leadId }: { leadId: string }) {
  const q = useLeadActivities(leadId, true);
  if (q.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    );
  }
  if (q.isError) return <ErrorState error={q.error} title="Could not load activity" onRetry={() => void q.refetch()} />;
  if (q.data.data.length === 0) return <EmptyState icon={ActivityIcon} title="No activity yet" description="Audits, status changes and notes will appear here." />;
  return (
    <ol className="flex flex-col">
      {q.data.data.map((a) => {
        const { text, icon: Icon } = describe(a);
        return (
          <li key={a.id} className="flex gap-3 border-l pb-4 pl-4 last:pb-0">
            <span className="-ml-8 flex size-8 shrink-0 items-center justify-center rounded-full border bg-surface text-muted-foreground">
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col">
              <p className="break-words text-sm">{text}</p>
              <time dateTime={a.createdAt} title={dateTime(a.createdAt)} className="text-xs text-muted-foreground">
                {timeAgo(a.createdAt)}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

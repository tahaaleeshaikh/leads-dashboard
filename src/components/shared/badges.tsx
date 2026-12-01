import { AlertOctagon, AlertTriangle, CheckCircle2, CircleDashed, Info, Loader2, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { AUDIT_STATUS_LABEL, LEAD_STATUSES, SEVERITY_LABEL, SITE_TYPES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { AuditStatus, LeadStatus, Severity, SiteType } from '@/types';

export function Badge({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-xs font-medium', className)}>{children}</span>;
}

const SEVERITY_STYLE: Record<Severity, { cls: string; Icon: typeof Info }> = {
  critical: { cls: 'border-critical/30 bg-critical-soft text-critical', Icon: AlertOctagon },
  warning: { cls: 'border-warning/30 bg-warning-soft text-warning', Icon: AlertTriangle },
  info: { cls: 'border-info/30 bg-info-soft text-info', Icon: Info },
};

/** Always an icon plus a label: severity is never conveyed by colour alone. */
export function SeverityBadge({ severity }: { severity: Severity }) {
  const { cls, Icon } = SEVERITY_STYLE[severity];
  return (
    <Badge className={cls}>
      <Icon className="size-3" aria-hidden />
      {SEVERITY_LABEL[severity]}
    </Badge>
  );
}

const LEAD_STATUS_STYLE: Record<LeadStatus, string> = {
  new: 'bg-muted text-muted-foreground',
  audited: 'border-info/30 bg-info-soft text-info',
  emailed: 'border-brand/30 bg-brand-soft text-foreground',
  opened: 'border-brand/30 bg-brand-soft text-foreground',
  replied: 'border-success/30 bg-success-soft text-success',
  meeting: 'border-success/30 bg-success-soft text-success',
  won: 'border-success/30 bg-success-soft text-success',
  lost: 'border-critical/30 bg-critical-soft text-critical',
};

export function StatusPill({ status }: { status: LeadStatus }) {
  const label = LEAD_STATUSES.find((s) => s.value === status)?.label ?? status;
  return <Badge className={LEAD_STATUS_STYLE[status]}>{label}</Badge>;
}

const AUDIT_STYLE: Record<AuditStatus, { cls: string; Icon: typeof Info; spin?: boolean }> = {
  queued: { cls: 'bg-muted text-muted-foreground', Icon: CircleDashed },
  running: { cls: 'border-info/30 bg-info-soft text-info', Icon: Loader2, spin: true },
  done: { cls: 'border-success/30 bg-success-soft text-success', Icon: CheckCircle2 },
  failed: { cls: 'border-critical/30 bg-critical-soft text-critical', Icon: XCircle },
  cancelled: { cls: 'bg-muted text-muted-foreground', Icon: XCircle },
};

export function AuditStatusBadge({ status }: { status: AuditStatus }) {
  const { cls, Icon, spin } = AUDIT_STYLE[status];
  return (
    <Badge className={cls}>
      <Icon className={cn('size-3', spin && 'animate-spin')} aria-hidden />
      {AUDIT_STATUS_LABEL[status]}
    </Badge>
  );
}

const SITE_TYPE_STYLE: Record<SiteType, string> = {
  landing: 'border-warning/30 bg-warning-soft text-foreground',
  app_landing: 'border-info/30 bg-info-soft text-foreground',
  website: 'bg-muted text-foreground',
  webapp: 'border-success/30 bg-success-soft text-foreground',
};

/** The kind of website, as a label (the hint explains it on hover). */
export function SiteTypeBadge({ type }: { type: SiteType | '' | undefined }) {
  const t = SITE_TYPES.find((x) => x.value === type);
  if (!t) return null;
  return (
    <span title={t.hint}>
      <Badge className={SITE_TYPE_STYLE[t.value]}>{t.label}</Badge>
    </span>
  );
}

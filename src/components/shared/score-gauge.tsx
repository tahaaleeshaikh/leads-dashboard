import { cn } from '@/lib/utils';

/** 0-49 red, 50-79 amber, 80-100 green. */
export function scoreTone(score: number): 'critical' | 'warning' | 'success' {
  if (score < 50) return 'critical';
  if (score < 80) return 'warning';
  return 'success';
}

const TONE_CLASS = { critical: 'text-critical', warning: 'text-warning', success: 'text-success' } as const;
const TONE_WORD = { critical: 'poor', warning: 'needs work', success: 'good' } as const;

interface ScoreGaugeProps {
  score: number | null | undefined;
  label?: string;
  size?: number;
  className?: string;
}

/** Circular gauge; the number and an accessible name carry the meaning, not just the colour. */
export function ScoreGauge({ score, label = 'Score', size = 96, className }: ScoreGaugeProps) {
  const stroke = Math.max(6, Math.round(size / 10));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const has = typeof score === 'number';
  const tone = has ? scoreTone(score) : null;
  const dash = has ? (c * Math.max(0, Math.min(100, score))) / 100 : 0;

  return (
    <div
      role="img"
      aria-label={has ? `${label}: ${score} out of 100, ${TONE_WORD[tone!]}` : `${label}: not available`}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        {has && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c}`}
            className={cn('stroke-current transition-[stroke-dasharray] duration-500', TONE_CLASS[tone!])}
          />
        )}
      </svg>
      <span className={cn('absolute font-semibold', size >= 96 ? 'text-2xl' : size >= 64 ? 'text-xl' : 'text-sm', has ? TONE_CLASS[tone!] : 'text-muted-foreground')}>
        {has ? Math.round(score) : '—'}
      </span>
    </div>
  );
}

/** Compact horizontal score for category rows. */
export function ScoreBar({ label, score }: { label: string; score: number | undefined }) {
  const has = typeof score === 'number';
  const tone = has ? scoreTone(score) : null;
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-sm text-muted-foreground">{label}</span>
      <div
        role="img"
        aria-label={has ? `${label}: ${score} out of 100` : `${label}: not measured`}
        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
      >
        {has && <div className={cn('h-full rounded-full', tone === 'critical' ? 'bg-critical' : tone === 'warning' ? 'bg-warning' : 'bg-success')} style={{ width: `${score}%` }} />}
      </div>
      <span className={cn('w-8 shrink-0 text-right text-sm font-medium', has ? TONE_CLASS[tone!] : 'text-muted-foreground')}>{has ? score : '—'}</span>
    </div>
  );
}

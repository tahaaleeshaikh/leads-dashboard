import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { scoreTone } from '@/components/shared/score-gauge';
import { number, shortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DayCount } from '@/types';

const TONE_BAR = { critical: 'bg-critical', warning: 'bg-warning', success: 'bg-success' } as const;
const TONE_TEXT = { critical: 'text-critical', warning: 'text-warning', success: 'text-success' } as const;
const TONE_WORD = { critical: 'poor', warning: 'needs work', success: 'good' } as const;

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export interface BarRow {
  key: string;
  label: React.ReactNode;
  value: number;
  /** Text shown on the right; defaults to the value */
  valueText?: React.ReactNode;
  /** Small line under the label */
  hint?: React.ReactNode;
  /** Colours the bar by a 0-100 score instead of the brand */
  score?: number;
  muted?: boolean;
}

/** Labelled horizontal bars. Every value is written out, so the bars only help the eye compare. */
export function BarList({ rows, max, label }: { rows: BarRow[]; max?: number; label: string }) {
  const top = Math.max(1, max ?? Math.max(...rows.map((r) => r.value)));
  return (
    <ul className="flex flex-col gap-3" aria-label={label}>
      {rows.map((r) => {
        const tone = r.score === undefined ? null : scoreTone(r.score);
        return (
          <li key={r.key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className={cn('min-w-0 text-sm', r.muted && 'text-muted-foreground')}>{r.label}</span>
              <span className="shrink-0 text-sm font-medium tabular-nums">{r.valueText ?? number(r.value)}</span>
            </div>
            {r.hint && <span className="-mt-1 text-xs text-muted-foreground">{r.hint}</span>}
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className={cn('h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none', tone ? TONE_BAR[tone] : r.muted ? 'bg-muted-foreground/40' : 'bg-brand-mark')}
                style={{ width: `${r.value > 0 ? Math.max(2, (r.value / top) * 100) : 0}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A score number with its plain-word meaning, tinted by health band. */
export function ScoreText({ score }: { score: number | null }) {
  if (score === null) return <span className="text-muted-foreground">Not audited</span>;
  const tone = scoreTone(score);
  return (
    <span className={TONE_TEXT[tone]}>
      {score}/100 <span className="font-normal">({TONE_WORD[tone]})</span>
    </span>
  );
}

/** One stacked bar of the three health bands, with a written legend. */
export function HealthMix({ poor, fair, good }: { poor: number; fair: number; good: number }) {
  const total = poor + fair + good;
  const bands = [
    { key: 'poor', label: 'Poor', range: '0-49', count: poor, bar: 'bg-critical', dot: 'bg-critical' },
    { key: 'fair', label: 'Needs work', range: '50-79', count: fair, bar: 'bg-warning', dot: 'bg-warning' },
    { key: 'good', label: 'Good', range: '80-100', count: good, bar: 'bg-success', dot: 'bg-success' },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`Of ${total} audited leads: ${poor} poor, ${fair} need work, ${good} good.`}
      >
        {bands.map((b) => b.count > 0 && <div key={b.key} className={cn('h-full first:rounded-l-full last:rounded-r-full', b.bar)} style={{ width: `${pct(b.count, total)}%` }} />)}
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {bands.map((b) => (
          <div key={b.key} className="flex flex-col gap-0.5">
            <dt className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
              <span className={cn('size-2 rounded-full', b.dot)} aria-hidden />
              {b.label}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">
              {number(b.count)} <span className="text-sm font-normal text-muted-foreground">{pct(b.count, total)}%</span>
            </dd>
            <dd className="text-xs text-muted-foreground tabular-nums">Score {b.range}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const SERIES = [
  { key: 'leads', label: 'Leads added', unit: 'lead' },
  { key: 'audits', label: 'Audits done', unit: 'audit' },
  { key: 'emails', label: 'Emails sent', unit: 'email' },
] as const;
type SeriesKey = (typeof SERIES)[number]['key'];

/** Day-by-day activity; one measure at a time so each keeps its own honest scale. */
export function ActivityChart({ data }: { data: Record<SeriesKey, DayCount[]> }) {
  const [active, setActive] = useState<SeriesKey>('leads');
  const series = SERIES.find((s) => s.key === active)!;
  const days = data[active];
  const total = days.reduce((n, d) => n + d.count, 0);
  const busiest = days.reduce((a, d) => (d.count > a.count ? d : a), days[0] ?? { date: '', count: 0 });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Measure" className="inline-flex rounded-md border bg-muted p-0.5">
          {SERIES.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={active === s.key}
              onClick={() => setActive(s.key)}
              className={cn(
                'h-9 rounded-[5px] px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:h-8',
                active === s.key && 'bg-surface-strong text-foreground shadow-sm',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <span className="font-medium text-foreground tabular-nums">{number(total)}</span> in this period
          {busiest.count > 0 && <> · busiest {shortDate(busiest.date)} ({busiest.count})</>}
        </p>
      </div>
      {total === 0 ? (
        <p className="flex h-56 items-center justify-center text-center text-sm text-muted-foreground">Nothing in this period yet.</p>
      ) : (
        <div className="h-56" role="img" aria-label={`Bar chart of ${series.label.toLowerCase()} per day. Total ${total}.`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days} margin={{ left: -16, right: 4, top: 4 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: 'var(--muted)' }}
                contentStyle={{ background: 'var(--surface-strong)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--foreground)' }}
                labelFormatter={(v) => shortDate(String(v))}
                formatter={(v) => [String(v), series.label]}
              />
              <Bar dataKey="count" fill="var(--brand-mark)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export { pct };

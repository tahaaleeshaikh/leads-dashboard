import { ImageOff, Maximize2 } from 'lucide-react';
import { API_URL } from '@/api/client';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, Skeleton } from '@/components/ui/primitives';
import { useAuditDetail, useLeadAudits } from '@/hooks/useAudits';
import { dateTime } from '@/lib/format';
import type { Lead, Screenshot } from '@/types';

function Shot({ shot, title }: { shot: Screenshot; title: string }) {
  const src = `${API_URL}${shot.url}`;
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h3 className="font-semibold">{title}</h3>
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className="group relative overflow-hidden rounded-md border" aria-label={`Enlarge ${title.toLowerCase()} screenshot`}>
            <img src={src} alt={`${title} screenshot of the website homepage`} width={shot.width} height={shot.height} loading="lazy" className="w-full" />
            <span className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-md bg-surface text-foreground opacity-90 shadow">
              <Maximize2 className="size-4" aria-hidden />
            </span>
          </button>
        </DialogTrigger>
        <DialogContent title={`${title} screenshot`} className="max-w-5xl">
          <img src={src} alt={`${title} screenshot of the website homepage, full size`} className="w-full rounded-md border" />
        </DialogContent>
      </Dialog>
      <p className="text-xs text-muted-foreground">
        {shot.width}x{shot.height}px
      </p>
    </Card>
  );
}

export function ScreenshotsTab({ lead }: { lead: Lead }) {
  const audits = useLeadAudits(lead.id);
  const latest = audits.data?.find((a) => a.status === 'done');
  const detail = useAuditDetail(latest?.id, !!latest);

  if (audits.isPending || (latest && detail.isPending)) return <Skeleton className="h-96" />;
  if (audits.isError) return <ErrorState error={audits.error} onRetry={() => void audits.refetch()} />;
  if (detail.isError) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />;
  if (!latest) return <EmptyState icon={ImageOff} title="No screenshots yet" description="Screenshots are taken when you run an audit." />;

  const desktop = detail.data?.screenshots.find((s) => s.type === 'desktop');
  const mobile = detail.data?.screenshots.find((s) => s.type === 'mobile');
  if (!desktop && !mobile) {
    return (
      <EmptyState
        icon={ImageOff}
        title="No screenshots in the latest audit"
        description={lead.siteDown ? 'The website was down, so no screenshots could be taken.' : 'The browser step could not run for this audit. See the skipped checks on the Audit tab for the reason.'}
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Taken {dateTime(latest.finishedAt)}. These are the real pages as a visitor sees them.</p>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        {desktop && <Shot shot={desktop} title="Desktop" />}
        {mobile && <Shot shot={mobile} title="Mobile" />}
      </div>
      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground">Problem areas are listed with evidence on the Audit tab.</CardContent>
      </Card>
    </div>
  );
}

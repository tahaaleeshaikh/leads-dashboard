import { BadgeCheck, Check, ExternalLink, Loader2, Mail, MessageCircle, Phone, RefreshCw, Smartphone, Star, UserRound, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, SeverityBadge } from '@/components/shared/badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/primitives';
import { useUpdateLead } from '@/hooks/useLeads';
import { useDecideApp, useFindContacts } from '@/hooks/useOutreach';
import { format } from 'date-fns';
import { number, plural, timeAgo } from '@/lib/format';
import type { ContactCandidate, Lead, LeadApp, Severity, SocialPlatform } from '@/types';

const SOCIAL_LABEL: Record<SocialPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  tiktok: 'TikTok',
  youtube: 'YouTube',
};
const SOCIAL_ORDER: SocialPlatform[] = ['facebook', 'instagram', 'linkedin', 'x', 'tiktok', 'youtube'];

const linkCls = 'underline-offset-4 hover:underline focus-visible:underline';
const chipCls = 'inline-flex h-9 items-center gap-1.5 rounded-md border bg-surface px-3 text-sm font-medium hover:bg-muted';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function EmailBadges({ c }: { c: ContactCandidate }) {
  return (
    <>
      {c.role === 'owner' && <Badge className="border-brand/30 bg-brand-soft text-foreground">Owner</Badge>}
      {c.role === 'generic' && <Badge className="bg-muted text-muted-foreground">General inbox</Badge>}
      {c.kind === 'verified' && (
        <Badge className="border-success/30 bg-success-soft text-success">
          <BadgeCheck className="size-3" aria-hidden />
          Verified
        </Badge>
      )}
      {c.kind === 'found' && <Badge className="bg-muted text-muted-foreground">Found on site</Badge>}
      {c.kind === 'guessed' && <Badge className="border-warning/30 bg-warning-soft text-warning">Guess, not confirmed</Badge>}
    </>
  );
}

const MATCH: Record<NonNullable<LeadApp['match']>, { label: string; cls: string }> = {
  linked: { label: 'Linked from the website', cls: 'bg-muted text-muted-foreground' },
  confirmed: { label: 'Developer matches the website', cls: 'border-success/30 bg-success-soft text-success' },
  possible: { label: 'Found by name, check it is theirs', cls: 'border-warning/30 bg-warning-soft text-warning' },
};

function MatchBadge({ app }: { app: LeadApp }) {
  if (app.confirmedByUser) return <Badge className="border-success/30 bg-success-soft text-success">Confirmed by you</Badge>;
  const match = app.match ?? 'linked';
  return <Badge className={MATCH[match].cls}>{MATCH[match].label}</Badge>;
}

function FindingList({ label, items }: { label: string; items: { severity: Severity; text: string }[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((p) => (
          <li key={p.text} className="flex flex-wrap items-start gap-2 text-sm">
            <SeverityBadge severity={p.severity} />
            <span className="min-w-0 flex-1">{p.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AppRow({ app, leadId }: { app: LeadApp; leadId: string }) {
  const decide = useDecideApp(leadId);
  const store = app.store === 'apple' ? 'App Store' : 'Google Play';
  const unknown = app.available && app.rating === undefined && app.ratingCount === undefined && !app.lastUpdated;
  return (
    <li className="flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <Smartphone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0">
            <p className="break-words text-sm font-medium">{app.name || 'Unnamed app'}</p>
            <p className="text-xs text-muted-foreground">{[store, app.developer && `by ${app.developer}`].filter(Boolean).join(' ')}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <MatchBadge app={app} />
            </div>
            {app.match === 'possible' && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Is this their app?</span>
                <Button type="button" size="sm" variant="secondary" onClick={() => decide.mutate({ app, decision: 'confirm' })} loading={decide.isPending && decide.variables?.decision === 'confirm'} disabled={decide.isPending}>
                  <Check className="size-4" aria-hidden />
                  Yes, it is theirs
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => decide.mutate({ app, decision: 'reject' })} loading={decide.isPending && decide.variables?.decision === 'reject'} disabled={decide.isPending}>
                  <X className="size-4" aria-hidden />
                  Not theirs
                </Button>
              </div>
            )}
          </div>
        </div>
        <a href={app.url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 text-sm ${linkCls}`}>
          Open in store
          <ExternalLink className="size-3" aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      {!app.available ? null : unknown ? (
        <p className="text-xs text-muted-foreground">The store could not be read, so this app was not checked.</p>
      ) : (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <div className="flex items-center gap-1">
            <dt className="sr-only">Rating</dt>
            <dd className="inline-flex items-center gap-1">
              {app.rating !== undefined ? (
                <>
                  <Star className="size-3 fill-warning text-warning" aria-hidden />
                  <span className="tabular-nums">{app.rating.toFixed(1)}</span>
                  <span className="text-muted-foreground">({number(app.ratingCount ?? 0)} ratings)</span>
                </>
              ) : (
                <span className="text-muted-foreground">No ratings yet</span>
              )}
            </dd>
          </div>
          {app.releasedAt && (
            <div className="flex gap-1">
              <dt className="text-muted-foreground">Published</dt>
              <dd>{format(new Date(app.releasedAt), 'MMM yyyy')}</dd>
            </div>
          )}
          {app.lastUpdated && (
            <div className="flex gap-1">
              <dt className="text-muted-foreground">Updated</dt>
              <dd>{format(new Date(app.lastUpdated), 'd MMM yyyy')}</dd>
            </div>
          )}
          {app.version && (
            <div className="flex gap-1">
              <dt className="text-muted-foreground">Version</dt>
              <dd className="tabular-nums">{app.version}</dd>
            </div>
          )}
        </dl>
      )}
      {app.supportEmail && (
        <p className="text-sm">
          <span className="text-muted-foreground">Support email </span>
          <a href={`mailto:${app.supportEmail}`} className={`[overflow-wrap:anywhere] ${linkCls}`}>
            {app.supportEmail}
          </a>
        </p>
      )}
      {app.feedbackSummary && <p className="text-sm">{app.feedbackSummary}</p>}
      {(app.features?.length ?? 0) > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">What the app offers, from its store description</p>
          <ul className="flex flex-wrap gap-1.5">
            {app.features!.map((f) => (
              <li key={f.name} title={f.note} className="rounded-md border bg-surface px-2 py-1 text-xs font-medium">
                {f.name}
                {f.note && <span className="font-normal text-muted-foreground"> · {f.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {app.whatsNew && (
        <details className="group text-sm">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">What&apos;s new in the latest version</summary>
          <p className="mt-1 whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">{app.whatsNew}</p>
        </details>
      )}
      <FindingList label="From the store listing" items={app.problems} />
      {(app.complaints?.length ?? 0) > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            What users complain about, from {plural(app.reviewsRead ?? 0, 'recent review')}
          </p>
          <ul className="flex flex-col gap-2">
            {app.complaints!.map((c) => (
              <li key={c.topic} className="text-sm">
                <span className="font-medium">{c.topic}</span> <span className="text-muted-foreground">· {plural(c.count, 'review')}</span>
                <q className="mt-0.5 block text-muted-foreground [overflow-wrap:anywhere]">{c.quote.replace(/^["“]|["”]$/g, '')}</q>
              </li>
            ))}
          </ul>
        </div>
      )}
      <FindingList label="Design, from the store screenshots" items={app.designIssues ?? []} />
      {!unknown && app.available && !app.problems.length && !app.complaints?.length && !app.designIssues?.length && (
        <p className="text-xs text-muted-foreground">
          {app.reviewsRead === undefined ? 'No problems in the store listing. User reviews are read when an AI key is set.' : 'No app problems found.'}
        </p>
      )}
    </li>
  );
}

export function ContactCard({ lead }: { lead: Lead }) {
  const find = useFindContacts(lead.id);
  const update = useUpdateLead(lead.id);
  const running = lead.contactsStatus === 'running' || find.isPending;
  const checked = lead.contactsStatus === 'done' || lead.contactsStatus === 'failed';

  const emails = lead.emailCandidates ?? [];
  // A typed address that discovery did not find still belongs in the list.
  const allEmails: ContactCandidate[] = lead.email && !emails.some((c) => c.email === lead.email) ? [{ email: lead.email, source: 'added by you', kind: 'found' }, ...emails] : emails;
  const phones = [lead.phone, ...(lead.phones ?? [])].filter(Boolean);
  const socials = SOCIAL_ORDER.filter((p) => lead.socials?.[p]);
  const apps = lead.apps ?? [];

  let status: ReactNode;
  if (running) {
    status = (
      <span className="inline-flex items-center gap-1.5">
        <Loader2 className="size-3 animate-spin" aria-hidden />
        Reading the website for emails, phones, social profiles and apps...
      </span>
    );
  } else if (lead.contactsStatus === 'failed') {
    status = 'The last check could not read the website. Try again.';
  } else if (checked && lead.contactsCheckedAt) {
    status = `Read from the website ${timeAgo(lead.contactsCheckedAt)}.`;
  } else {
    status = 'Not checked yet. We read the home, contact, about and team pages.';
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>Contact details</CardTitle>
          <CardDescription aria-live="polite">{status}</CardDescription>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={() => find.mutate()} loading={find.isPending} disabled={running}>
          <RefreshCw className="size-4" aria-hidden />
          {checked ? 'Check again' : 'Find contacts'}
        </Button>
      </CardHeader>
      <CardContent className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Section title="Owner">
            {lead.ownerName ? (
              <p className="flex items-center gap-2 text-sm">
                <UserRound className="size-4 text-muted-foreground" aria-hidden />
                <span className="font-medium">{lead.ownerName}</span>
                {lead.ownerTitle && <span className="text-muted-foreground">{lead.ownerTitle}</span>}
              </p>
            ) : (
              <Empty>{checked ? 'No owner or founder is named on the website.' : 'Not checked yet.'}</Empty>
            )}
          </Section>

          <Section title="Email">
            {allEmails.length === 0 ? (
              <Empty>{checked ? 'No email address on the website.' : 'Not checked yet.'}</Empty>
            ) : (
              <ul className="flex flex-col gap-3">
                {allEmails.map((c) => (
                  <li key={c.email} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a href={`mailto:${c.email}`} className={`inline-flex min-w-0 items-center gap-2 text-sm font-medium ${linkCls}`}>
                        <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="[overflow-wrap:anywhere]">{c.email}</span>
                      </a>
                      {c.email === lead.email ? (
                        <span className="text-xs font-medium text-muted-foreground">Used for outreach</span>
                      ) : (
                        <Button type="button" size="sm" variant="ghost" onClick={() => update.mutate({ email: c.email })}>
                          Use for outreach
                        </Button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      <EmailBadges c={c} />
                      {c.source && <span className="text-xs text-muted-foreground">{c.source}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Phone">
            {phones.length === 0 && !lead.whatsappUrl ? (
              <Empty>{checked ? 'No phone number found.' : 'Not checked yet.'}</Empty>
            ) : (
              <div className="flex flex-wrap gap-2">
                {phones.map((p) => (
                  <a key={p} href={`tel:${p.replace(/[^\d+]/g, '')}`} className={chipCls}>
                    <Phone className="size-4 text-muted-foreground" aria-hidden />
                    <span className="tabular-nums">{p}</span>
                  </a>
                ))}
                {lead.whatsappUrl && (
                  <a href={lead.whatsappUrl} target="_blank" rel="noopener noreferrer" className={chipCls}>
                    <MessageCircle className="size-4 text-success" aria-hidden />
                    WhatsApp
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
              </div>
            )}
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <Section title="Social profiles">
            {socials.length === 0 ? (
              <Empty>{checked ? 'The website links to no social profiles.' : 'Not checked yet.'}</Empty>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {socials.map((p) => (
                  <li key={p}>
                    <a href={lead.socials![p]} target="_blank" rel="noopener noreferrer" className={chipCls}>
                      {SOCIAL_LABEL[p]}
                      <ExternalLink className="size-3 text-muted-foreground" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Apps">
            {apps.length === 0 ? (
              <Empty>{checked ? 'No app was found in the App Store or Google Play.' : 'Not checked yet.'}</Empty>
            ) : (
              <ul className="flex flex-col gap-3">
                {apps.map((a) => (
                  <AppRow key={`${a.store}:${a.appId}`} app={a} leadId={lead.id} />
                ))}
              </ul>
            )}
          </Section>
        </div>
      </CardContent>
    </Card>
  );
}

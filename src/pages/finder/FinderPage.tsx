import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Info, KeyRound, RefreshCw, Search as SearchIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/api/client';
import { searchesApi } from '@/api/searches';
import { SearchResults } from '@/components/finder/SearchResults';
import { EmptyState, ErrorState, PageHeader } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Field, Input, Label, Select } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Skeleton } from '@/components/ui/primitives';
import { useSettings } from '@/hooks/useSettings';
import { useRunSearch, useSaveResults, useSearchEstimate, useSearchHistory } from '@/hooks/useSearches';
import { CITY_SUGGESTIONS, NICHE_SUGGESTIONS, countryNames } from '@/lib/constants';
import { plural, timeAgo, usd } from '@/lib/format';
import type { Search, SearchInput } from '@/types';

const COUNTRIES = countryNames();
const COUNT_OPTIONS = ['5', '10', '15', '20', '25', '30', '35', '40'] as const;

const ratingField = z
  .string()
  .transform((v) => (v.trim() === '' ? undefined : Number(v)))
  .pipe(z.number({ error: 'Enter a number from 0 to 5' }).min(0, 'Use 0 to 5').max(5, 'Use 0 to 5').optional());

const formSchema = z
  .object({
    country: z.string().trim().min(1, 'Choose a country').refine((v) => COUNTRIES.includes(v), 'Choose a country from the list'),
    city: z.string().trim().min(1, 'Enter a city').max(100),
    niche: z.string().trim().min(2, 'Enter a niche, for example dentist').max(100),
    count: z.enum(COUNT_OPTIONS),
    mustHaveWebsite: z.boolean(),
    excludeContacted: z.boolean(),
    excludeDuplicates: z.boolean(),
    minRating: ratingField,
    maxRating: ratingField,
  })
  .refine((v) => v.minRating === undefined || v.maxRating === undefined || v.minRating <= v.maxRating, {
    message: 'Minimum rating cannot be higher than the maximum',
    path: ['minRating'],
  });
type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

const DEFAULTS: FormInput = {
  country: '',
  city: '',
  niche: '',
  count: '10',
  mustHaveWebsite: true,
  excludeContacted: false,
  excludeDuplicates: true,
  minRating: '',
  maxRating: '',
};

function toSearchInput(v: FormOutput): SearchInput {
  return {
    country: v.country,
    city: v.city,
    niche: v.niche,
    count: Number(v.count),
    filters: {
      mustHaveWebsite: v.mustHaveWebsite,
      excludeContacted: v.excludeContacted,
      excludeDuplicates: v.excludeDuplicates,
      ...(v.minRating !== undefined ? { minRating: v.minRating } : {}),
      ...(v.maxRating !== undefined ? { maxRating: v.maxRating } : {}),
    },
  };
}

function fromSearch(s: Pick<Search, 'country' | 'city' | 'niche' | 'count' | 'filters'>): FormInput {
  return {
    country: s.country,
    city: s.city,
    niche: s.niche,
    // Searches saved before the 5-40 options may ask for 50: re-run them with the highest option.
    count: String(Math.min(40, Math.max(5, Math.round(s.count / 5) * 5))) as (typeof COUNT_OPTIONS)[number],
    mustHaveWebsite: s.filters.mustHaveWebsite,
    excludeContacted: s.filters.excludeContacted,
    excludeDuplicates: s.filters.excludeDuplicates,
    minRating: s.filters.minRating === undefined ? '' : String(s.filters.minRating),
    maxRating: s.filters.maxRating === undefined ? '' : String(s.filters.maxRating),
  };
}

function CheckRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}

export default function FinderPage() {
  const qc = useQueryClient();
  const settings = useSettings();
  const run = useRunSearch();
  const history = useSearchHistory();
  const [searchId, setSearchId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [auditing, setAuditing] = useState<Set<string>>(new Set());

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isValid },
  } = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(formSchema), mode: 'onChange', defaultValues: DEFAULTS });

  const watched = useWatch({ control });
  const parsed = useMemo(() => formSchema.safeParse(watched), [watched]);
  const estimate = useSearchEstimate(parsed.success ? toSearchInput(parsed.data) : null);

  const country = watched.country ?? '';
  const cityOptions = CITY_SUGGESTIONS[country] ?? [];

  const result = useQuery({ queryKey: ['search', searchId], queryFn: () => searchesApi.get(searchId!), enabled: !!searchId });
  const save = useSaveResults(searchId ?? '');
  const placesKeyMissing = settings.data && !settings.data.keys.places.set;

  // Clear selection whenever a different search is shown
  useEffect(() => setSelected(new Set()), [searchId]);

  const execute = (values: FormOutput) => {
    run.mutate(toSearchInput(values), {
      onSuccess: (s) => {
        qc.setQueryData(['search', s.id], s);
        setSearchId(s.id);
      },
    });
  };

  const audit = (placeIds: string[]) => {
    setAuditing((cur) => new Set([...cur, ...placeIds]));
    save.mutate(
      { placeIds, audit: true },
      {
        onSettled: () =>
          setAuditing((cur) => {
            const next = new Set(cur);
            placeIds.forEach((p) => next.delete(p));
            return next;
          }),
        onSuccess: () => setSelected(new Set()),
      },
    );
  };

  const keyError = run.error instanceof ApiError && run.error.code === 'API_KEY_MISSING';
  const results = result.data?.results ?? [];

  return (
    <>
      <PageHeader title="Lead Finder" description="Find real businesses with a website in any city and niche, then audit them." />

      {placesKeyMissing && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft p-4 text-sm">
          <KeyRound className="mt-1 size-4 shrink-0 text-warning" aria-hidden />
          <span>Lead search is not available right now because the Google Places connection is not set up on the server. Please contact your administrator.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>New search</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(execute)} noValidate className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Country" error={errors.country?.message}>
                  {(a) => (
                    <Controller
                      control={control}
                      name="country"
                      render={({ field }) => <Combobox {...a} value={field.value} onChange={field.onChange} options={COUNTRIES} allowCustom={false} placeholder="Search countries" />}
                    />
                  )}
                </Field>
                <Field label="City" error={errors.city?.message}>
                  {(a) => (
                    <Controller
                      control={control}
                      name="city"
                      render={({ field }) => <Combobox {...a} value={field.value} onChange={field.onChange} options={cityOptions} placeholder="For example Lahore" />}
                    />
                  )}
                </Field>
                <Field label="Niche" error={errors.niche?.message}>
                  {(a) => (
                    <Controller
                      control={control}
                      name="niche"
                      render={({ field }) => <Combobox {...a} value={field.value} onChange={field.onChange} options={NICHE_SUGGESTIONS} placeholder="For example dentist" />}
                    />
                  )}
                </Field>
                <Field label="Number of leads" error={errors.count?.message}>
                  {(a) => (
                    <Select {...a} {...register('count')}>
                      {COUNT_OPTIONS.map((n) => (
                        <option key={n} value={n}>
                          {n} leads
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              </div>

              <fieldset className="flex flex-col gap-2 rounded-lg border p-4">
                <legend className="px-1 text-sm font-medium">Filters</legend>
                <Controller control={control} name="mustHaveWebsite" render={({ field }) => <CheckRow id="f-site" label="Must have a website" checked={field.value} onChange={field.onChange} />} />
                <Controller control={control} name="excludeDuplicates" render={({ field }) => <CheckRow id="f-dupes" label="Exclude businesses already saved as leads" checked={field.value} onChange={field.onChange} />} />
                <Controller control={control} name="excludeContacted" render={({ field }) => <CheckRow id="f-contacted" label="Exclude businesses already contacted" checked={field.value} onChange={field.onChange} />} />
                <div className="mt-2 grid gap-4 sm:grid-cols-2">
                  <Field label="Minimum rating" error={errors.minRating?.message}>
                    {(a) => <Input inputMode="decimal" placeholder="Any" {...a} {...register('minRating')} />}
                  </Field>
                  <Field label="Maximum rating" error={errors.maxRating?.message} hint="Low ratings often mean unhappy customers and room to help.">
                    {(a) => <Input inputMode="decimal" placeholder="Any" {...a} {...register('maxRating')} />}
                  </Field>
                </div>
              </fieldset>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 text-sm text-muted-foreground" aria-live="polite">
                  <Info className="mt-1 size-4 shrink-0" aria-hidden />
                  {!parsed.success ? (
                    'Fill in the form to see the estimated cost.'
                  ) : estimate.isPending ? (
                    'Calculating cost...'
                  ) : estimate.isError ? (
                    'Cost estimate unavailable.'
                  ) : estimate.data.cached ? (
                    'Searched within the last 30 days: served from cache, no cost.'
                  ) : (
                    `Estimated cost: up to ${usd(estimate.data.estimatedCostUsd)} (${plural(estimate.data.maxRequests, 'Google request')}).`
                  )}
                </p>
                <Button type="submit" loading={run.isPending} disabled={!isValid || !!placesKeyMissing}>
                  <SearchIcon className="size-4" aria-hidden />
                  Find leads
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4" aria-hidden />
              Recent searches
            </CardTitle>
            <CardDescription>Re-running a search from the last 30 days is free.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {history.isPending ? (
              <div className="flex flex-col gap-2" aria-busy="true">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : history.isError ? (
              <ErrorState error={history.error} title="Could not load history" onRetry={() => void history.refetch()} />
            ) : history.data.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your searches will be listed here.</p>
            ) : (
              <ul className="flex flex-col divide-y">
                {history.data.data.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                    <button type="button" className="flex min-h-11 min-w-0 flex-1 flex-col text-left" onClick={() => setSearchId(s.id)} aria-label={`View results of ${s.niche} in ${s.city}`}>
                      <span className="truncate text-sm font-medium">
                        {s.niche} in {s.city}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {s.country} · {plural(s.resultsCount, 'result')} · {timeAgo(s.createdAt)}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Re-run ${s.niche} in ${s.city}`}
                      disabled={run.isPending || !!placesKeyMissing}
                      onClick={() => {
                        reset(fromSearch(s));
                        execute(formSchema.parse(fromSearch(s)));
                      }}
                    >
                      <RefreshCw className="size-4" aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <section aria-label="Search results" className="flex flex-col gap-4">
        {run.isPending ? (
          <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
            <p className="text-sm text-muted-foreground">Searching Google Places... this can take a few seconds.</p>
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : run.isError && !result.data ? (
          keyError ? (
            <EmptyState icon={KeyRound} title="Lead search is not set up" description="The Google Places connection is not configured on the server. Please contact your administrator." />
          ) : (
            <ErrorState error={run.error} title="The search failed" onRetry={() => parsed.success && execute(parsed.data)} />
          )
        ) : !searchId ? (
          <EmptyState icon={SearchIcon} title="No search yet" description="Choose a country, city and niche above. Real businesses with websites will appear here, ready to audit." />
        ) : result.isPending ? (
          <Skeleton className="h-64" />
        ) : result.isError ? (
          <ErrorState error={result.error} title="Could not load these results" onRetry={() => void result.refetch()} />
        ) : results.length === 0 ? (
          <EmptyState icon={SearchIcon} title="No businesses matched" description="Try a bigger city, a different niche, or relax the filters (rating limits and the website requirement)." />
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold">
                {result.data.niche} in {result.data.city}
              </h2>
              <p className="text-sm text-muted-foreground">
                {plural(results.length, 'business', 'businesses')} ·{' '}
                {result.data.fromCache ? 'served from cache (free)' : `${plural(result.data.apiRequests, 'search request')}, about ${usd(result.data.cost)}`}
              </p>
            </div>
            {(result.data.rejectedWebsites ?? 0) > 0 && (
              <p className="text-sm text-muted-foreground">
                {plural(result.data.rejectedWebsites!, 'business was', 'businesses were')} left out because the website was not really theirs (online games, gambling, a different site, or unrelated content).
              </p>
            )}
            {results.length < result.data.count && (
              <p className="rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-foreground">
                Only {results.length} of the {result.data.count} leads you asked for matched in {result.data.city}. Try a nearby city, a broader niche, or relax the filters.
              </p>
            )}
            <SearchResults
              results={results}
              selected={selected}
              onSelectedChange={setSelected}
              onAudit={audit}
              onSave={(placeIds, listName) => save.mutate({ placeIds, listName: listName || undefined, audit: false }, { onSuccess: () => setSelected(new Set()) })}
              auditingIds={auditing}
              busy={save.isPending}
            />
          </>
        )}
      </section>
    </>
  );
}

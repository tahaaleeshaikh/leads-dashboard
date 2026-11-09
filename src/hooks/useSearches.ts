import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import { searchesApi } from '@/api/searches';
import { plural } from '@/lib/format';
import type { SearchInput } from '@/types';

export function useSearchHistory(page = 1) {
  return useQuery({ queryKey: ['searches', page], queryFn: () => searchesApi.list(page, 8) });
}

/** Cost estimate shown before running; only fetched once the form is valid. */
export function useSearchEstimate(input: SearchInput | null) {
  return useQuery({
    queryKey: ['search-estimate', input],
    queryFn: () => searchesApi.estimate(input!),
    enabled: !!input,
    staleTime: 30_000,
  });
}

export function useRunSearch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SearchInput) => searchesApi.run(input),
    onSuccess: (search) => {
      void qc.invalidateQueries({ queryKey: ['searches'] });
      void qc.invalidateQueries({ queryKey: ['search-estimate'] });
      void qc.invalidateQueries({ queryKey: ['settings'] });
      toast.success(search.resultsCount === 0 ? 'Search finished, no matching businesses' : `Found ${plural(search.resultsCount, 'business', 'businesses')}`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useSaveResults(searchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { placeIds: string[]; listName?: string; audit: boolean }) => searchesApi.saveResults(searchId, input),
    onSuccess: (r, vars) => {
      void qc.invalidateQueries({ queryKey: ['search', searchId] });
      void qc.invalidateQueries({ queryKey: ['leads'] });
      void qc.invalidateQueries({ queryKey: ['lead-options'] });
      void qc.invalidateQueries({ queryKey: ['audits'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      const parts = [`${plural(r.saved.length, 'lead')} saved`];
      if (vars.audit) parts.push(`${r.auditsQueued} queued for audit`);
      if (r.skipped.length) parts.push(`${r.skipped.length} skipped (${r.skipped[0]?.reason})`);
      toast.success(parts.join(', '));
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

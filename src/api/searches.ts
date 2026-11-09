import type { PageMeta, SaveResultsResponse, Search, SearchEstimate, SearchInput } from '@/types';
import { http, qs } from './client';

export const searchesApi = {
  estimate: (input: SearchInput) => http.post<SearchEstimate>('/searches/estimate', input),
  run: (input: SearchInput) => http.post<Search>('/searches', input),
  list: (page = 1, pageSize = 10) =>
    http.page<Omit<Search, 'results'>>(`/searches${qs({ page, pageSize })}`) as Promise<{ data: Omit<Search, 'results'>[]; meta: PageMeta }>,
  get: (id: string) => http.get<Search>(`/searches/${id}`),
  saveResults: (id: string, input: { placeIds: string[]; listName?: string; audit: boolean }) =>
    http.post<SaveResultsResponse>(`/searches/${id}/leads`, input),
};

import type { Activity, Lead, LeadFilterOptions, LeadStatus, PageMeta } from '@/types';
import { http, qs } from './client';

export interface LeadFilters {
  q?: string;
  status?: LeadStatus[];
  niche?: string;
  country?: string;
  tag?: string;
  healthMin?: number;
  healthMax?: number;
  hasEmail?: boolean;
  siteType?: string;
  sort: string;
  order: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export type BulkOperation =
  | { action: 'audit' }
  | { action: 'addTag'; value: string }
  | { action: 'removeTag'; value: string }
  | { action: 'status'; value: LeadStatus }
  | { action: 'delete' };

export interface NewLead {
  businessName: string;
  websiteUrl: string;
  email?: string;
  phone?: string;
  niche?: string;
  country?: string;
  city?: string;
}

export type LeadPatch = Partial<Pick<Lead, 'businessName' | 'status' | 'tags' | 'notes' | 'dealValue' | 'email' | 'phone' | 'address'>>;

export const leadsApi = {
  list: (f: LeadFilters, signal?: AbortSignal) =>
    http.page<Lead>(
      `/leads${qs({ ...f, status: f.status, hasEmail: f.hasEmail === undefined ? undefined : String(f.hasEmail) })}`,
      signal,
    ) as Promise<{ data: Lead[]; meta: PageMeta }>,
  options: () => http.get<LeadFilterOptions>('/leads/options'),
  get: (id: string) => http.get<Lead>(`/leads/${id}`),
  create: (input: NewLead) => http.post<Lead>('/leads', input),
  update: (id: string, patch: LeadPatch) => http.patch<Lead>(`/leads/${id}`, patch),
  remove: (id: string) => http.delete<{ deleted: number }>(`/leads/${id}`),
  bulk: (ids: string[], operation: BulkOperation) =>
    http.post<{ affected: number; skipped?: { leadId: string; reason: string }[] }>('/leads/bulk', { ids, operation }),
  activities: (id: string, page = 1, pageSize = 50) =>
    http.page<Activity>(`/leads/${id}/activities${qs({ page, pageSize })}`) as Promise<{ data: Activity[]; meta: PageMeta }>,
};

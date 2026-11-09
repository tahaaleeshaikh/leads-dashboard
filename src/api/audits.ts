import type { AuditDetail, AuditStatus, Issue, PageMeta, QueueAudit } from '@/types';
import { http, qs } from './client';

export interface QueueResponse {
  data: QueueAudit[];
  meta: PageMeta & { summary: Record<AuditStatus, number> };
}

export const auditsApi = {
  start: (leadId: string) => http.post<{ auditId: string }>(`/leads/${leadId}/audit`),
  bulk: (leadIds: string[]) =>
    http.post<{ queued: { leadId: string; auditId: string }[]; skipped: { leadId: string; reason: string }[] }>('/audits/bulk', { leadIds }),
  queue: (params: { status?: AuditStatus[]; page: number; pageSize: number }) =>
    http.page<QueueAudit>(`/audits/queue${qs(params)}`) as unknown as Promise<QueueResponse>,
  detail: (id: string) => http.get<AuditDetail>(`/audits/${id}`),
  forLead: (leadId: string) =>
    http.get<{ id: string; status: AuditStatus; healthScore?: number; createdAt: string; finishedAt?: string; step: string; progress: number; error?: string | null; siteDown?: boolean }[]>(
      `/leads/${leadId}/audits`,
    ),
  retry: (id: string) => http.post(`/audits/${id}/retry`),
  cancel: (id: string) => http.post(`/audits/${id}/cancel`),
  patchIssue: (id: string, patch: { hidden?: boolean; editedText?: string }) => http.patch<Issue>(`/issues/${id}`, patch),
};

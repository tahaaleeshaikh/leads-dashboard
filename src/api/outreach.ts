import type { ContactsResult, Email, Language, Lead, LeadApp, Report, SendCheck, Tone } from '@/types';
import { http } from './client';

export const outreachApi = {
  // AI
  explain: (auditId: string) => http.post<{ queued: boolean }>(`/audits/${auditId}/explain`),
  // contacts
  findContacts: (leadId: string) => http.post<ContactsResult>(`/leads/${leadId}/contacts`),
  decideApp: (leadId: string, app: Pick<LeadApp, 'store' | 'appId'>, decision: 'confirm' | 'reject') =>
    http.post<Lead>(`/leads/${leadId}/apps/decision`, { store: app.store, appId: app.appId, decision }),
  // reports
  createReport: (leadId: string, input: { issueIds?: string[]; note?: string }) => http.post<Report>(`/leads/${leadId}/report`, input),
  leadReports: (leadId: string) => http.get<Report[]>(`/leads/${leadId}/reports`),
  reports: () => http.get<Report[]>('/reports'),
  deleteReport: (id: string) => http.delete(`/reports/${id}`),
  // emails
  draft: (leadId: string, input: { tone: Tone; language: Language }) => http.post<Email>(`/leads/${leadId}/email/draft`, input),
  leadEmails: (leadId: string) => http.get<Email[]>(`/leads/${leadId}/emails`),
  updateEmail: (id: string, patch: Partial<Pick<Email, 'to' | 'subject' | 'body'>> & { reportId?: string | null }) => http.patch<Email>(`/emails/${id}`, patch),
  deleteEmail: (id: string) => http.delete(`/emails/${id}`),
  preflight: (id: string) => http.get<SendCheck>(`/emails/${id}/preflight`),
  approve: (id: string) => http.post<Email>(`/emails/${id}/approve`),
  sendTest: (id: string, to: string) => http.post(`/emails/${id}/test`, { to }),
  send: (id: string) => http.post<Email>(`/emails/${id}/send`),
};

/** Reports are PDFs behind login: open them with the session cookie. */
export function reportUrl(id: string, base: string, inline = false): string {
  return `${base}/api/reports/${id}/download${inline ? '?inline=1' : ''}`;
}

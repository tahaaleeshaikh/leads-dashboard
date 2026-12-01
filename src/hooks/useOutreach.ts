import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import { outreachApi } from '@/api/outreach';
import { plural } from '@/lib/format';
import type { Language, LeadApp, Tone } from '@/types';

export function useLeadReports(leadId: string, enabled = true) {
  return useQuery({ queryKey: ['lead-reports', leadId], queryFn: () => outreachApi.leadReports(leadId), enabled });
}
export function useReports() {
  return useQuery({ queryKey: ['reports'], queryFn: outreachApi.reports });
}
export function useLeadEmails(leadId: string, enabled = true) {
  return useQuery({ queryKey: ['lead-emails', leadId], queryFn: () => outreachApi.leadEmails(leadId), enabled });
}
export function usePreflight(emailId: string | undefined, version: string) {
  return useQuery({ queryKey: ['preflight', emailId, version], queryFn: () => outreachApi.preflight(emailId!), enabled: !!emailId });
}

function useInvalidate(leadId: string) {
  const qc = useQueryClient();
  return () => {
    for (const key of [['lead', leadId], ['lead-audits', leadId], ['lead-activities', leadId], ['lead-reports', leadId], ['lead-emails', leadId], ['reports'], ['leads'], ['dashboard']]) {
      void qc.invalidateQueries({ queryKey: key });
    }
  };
}

export function useFindContacts(leadId: string) {
  const invalidate = useInvalidate(leadId);
  return useMutation({
    mutationFn: () => outreachApi.findContacts(leadId),
    onSuccess: (r) => {
      invalidate();
      const found = [
        r.candidates.length && plural(r.candidates.length, 'email address', 'email addresses'),
        r.phones.length && plural(r.phones.length, 'phone number'),
        Object.keys(r.socials).length && plural(Object.keys(r.socials).length, 'social profile'),
        r.apps.length && plural(r.apps.length, 'app'),
      ].filter(Boolean);
      if (found.length === 0) toast.message('No contact details were found on the website.');
      else toast.success(`Found ${found.join(', ')}`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

/** The owner says an app found by name is (or is not) the business's own. */
export function useDecideApp(leadId: string) {
  const invalidate = useInvalidate(leadId);
  return useMutation({
    mutationFn: ({ app, decision }: { app: LeadApp; decision: 'confirm' | 'reject' }) => outreachApi.decideApp(leadId, app, decision),
    onSuccess: (_lead, v) => {
      invalidate();
      toast.success(v.decision === 'confirm' ? 'App confirmed. It will appear in reports and emails.' : 'App removed. It will not be added again.');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useExplain(auditId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => outreachApi.explain(auditId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['audit', auditId] });
      toast.success('Writing plain-language explanations...');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useCreateReport(leadId: string) {
  const invalidate = useInvalidate(leadId);
  return useMutation({
    mutationFn: (input: { issueIds?: string[]; note?: string }) => outreachApi.createReport(leadId, input),
    onSuccess: () => {
      invalidate();
      toast.success('PDF report created');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useDeleteReport(leadId: string) {
  const invalidate = useInvalidate(leadId);
  return useMutation({
    mutationFn: (id: string) => outreachApi.deleteReport(id),
    onSuccess: () => {
      invalidate();
      toast.success('Report deleted');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useCreateDraft(leadId: string) {
  const invalidate = useInvalidate(leadId);
  return useMutation({
    mutationFn: (input: { tone: Tone; language: Language }) => outreachApi.draft(leadId, input),
    onSuccess: () => {
      invalidate();
      toast.success('Draft written');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useEmailActions(leadId: string) {
  const invalidate = useInvalidate(leadId);
  const qc = useQueryClient();
  const refresh = () => {
    invalidate();
    void qc.invalidateQueries({ queryKey: ['preflight'] });
  };
  return {
    save: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof outreachApi.updateEmail>[1] }) => outreachApi.updateEmail(id, patch),
      onSuccess: refresh,
      onError: (err) => toast.error(errorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => outreachApi.deleteEmail(id),
      onSuccess: () => {
        refresh();
        toast.success('Draft deleted');
      },
      onError: (err) => toast.error(errorMessage(err)),
    }),
    approve: useMutation({
      mutationFn: (id: string) => outreachApi.approve(id),
      onSuccess: () => {
        refresh();
        toast.success('Approved. You can send it now.');
      },
      onError: (err) => toast.error(errorMessage(err)),
    }),
    test: useMutation({
      mutationFn: ({ id, to }: { id: string; to: string }) => outreachApi.sendTest(id, to),
      onSuccess: (_r, v) => {
        refresh();
        toast.success(`Test email sent to ${v.to}`);
      },
      onError: (err) => toast.error(errorMessage(err)),
    }),
    send: useMutation({
      mutationFn: (id: string) => outreachApi.send(id),
      onSuccess: () => {
        refresh();
        toast.success('Email sent');
      },
      onError: (err) => {
        refresh();
        toast.error(errorMessage(err));
      },
    }),
  };
}

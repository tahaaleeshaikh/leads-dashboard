import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import { auditsApi } from '@/api/audits';
import type { AuditDetail, AuditStatus, Issue } from '@/types';
import { useUi } from '@/store/ui';

export function useAuditQueue(params: { status?: AuditStatus[]; page: number; pageSize: number }) {
  const streamStatus = useUi((s) => s.streamStatus);
  return useQuery({
    queryKey: ['audits', params],
    queryFn: () => auditsApi.queue(params),
    placeholderData: keepPreviousData,
    // The live stream normally keeps this fresh; polling is the fallback if it is down
    refetchInterval: streamStatus === 'live' ? false : 3000,
  });
}

export function useAuditDetail(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['audit', id],
    queryFn: () => auditsApi.detail(id!),
    enabled: !!id && enabled,
    // The AI explanation is written in the background after the audit: keep checking until it is finished
    refetchInterval: (q) => {
      const s = q.state.data?.audit.ai?.status;
      return s === 'queued' || s === 'running' ? 2000 : false;
    },
  });
}

export function useLeadAudits(leadId: string) {
  return useQuery({
    queryKey: ['lead-audits', leadId],
    queryFn: () => auditsApi.forLead(leadId),
    // Safety net next to the live stream: while an audit is running, keep checking (covers a dropped connection)
    refetchInterval: (q) => (q.state.data?.some((a) => a.status === 'queued' || a.status === 'running') ? 3000 : false),
  });
}

export function useRetryAudit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => auditsApi.retry(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['audits'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Audit queued again');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useCancelAudit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => auditsApi.cancel(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['audits'] });
      toast.success('Audit cancelled');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

/** Hide or edit an issue; updates the cached audit immediately (optimistic). */
export function usePatchIssue(auditId: string, leadId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: { hidden?: boolean; editedText?: string } }) => auditsApi.patchIssue(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: ['audit', auditId] });
      const previous = qc.getQueryData<AuditDetail>(['audit', auditId]);
      if (previous) {
        qc.setQueryData<AuditDetail>(['audit', auditId], { ...previous, issues: previous.issues.map((i: Issue) => (i.id === id ? { ...i, ...patch } : i)) });
      }
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(['audit', auditId], ctx.previous);
      toast.error(errorMessage(err));
    },
    onSuccess: (_issue, { patch }) => {
      void qc.invalidateQueries({ queryKey: ['lead', leadId] });
      void qc.invalidateQueries({ queryKey: ['lead-activities', leadId] });
      if (patch.editedText !== undefined) toast.success('Issue text saved');
    },
  });
}
